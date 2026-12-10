// Prevé-Col - Sistema de alertas tempranas por riesgo climatico
// ---------------------------------------------------------------
// Fuentes de datos (APIs publicas de Open-Meteo, sin API key):
//   - Geocoding: busqueda de cualquier municipio de Colombia por nombre.
//   - Forecast:  clima en tiempo real por coordenadas.
// Persistencia local de reportes: localStorage.

"use strict";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL  = "https://api.open-meteo.com/v1/forecast";

// Umbrales de clasificacion de riesgo (heuristicos, ajustables a criterios IDEAM).
const UMBRAL_LLUVIA_ALTA  = 20; // mm/dia
const UMBRAL_LLUVIA_MEDIA = 5;  // mm/dia
const UMBRAL_VIENTO       = 40; // km/h

const NIVELES = {
  bajo:  { fondo: "#eaf4ec", borde: "#2f7d46", texto: "#1d4d2b", titulo: "Riesgo bajo" },
  medio: { fondo: "#fbf3e2", borde: "#b8860b", texto: "#6b4e00", titulo: "Riesgo medio" },
  alto:  { fondo: "#f8e7e3", borde: "#b23b1e", texto: "#7a2412", titulo: "Riesgo alto" }
};

// Debounce para no disparar una peticion por cada tecla.
function debounce(fn, ms) {
  let t;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), ms);
  };
}

function iniciar() {
  configurarTema();

  const input = document.getElementById("busqueda");
  input.addEventListener("input", debounce(buscarMunicipios, 350));

  document.getElementById("btn-ubicacion").addEventListener("click", usarMiUbicacion);
  document.getElementById("form-reporte").addEventListener("submit", guardarReporte);
  pintarReportes();

  // Mapa nacional de alertas (carga diferida tras pintar la pagina).
  if (window.L && document.getElementById("mapa")) {
    cargarMapa();
  }
}

// ---------- Tema claro / oscuro ----------
function configurarTema() {
  const btn = document.getElementById("btn-tema");
  actualizarBotonTema(btn);
  btn.addEventListener("click", function () {
    const actual = document.documentElement.getAttribute("data-tema");
    const nuevo = actual === "oscuro" ? "claro" : "oscuro";
    document.documentElement.setAttribute("data-tema", nuevo);
    localStorage.setItem("preve_tema", nuevo);
    actualizarBotonTema(btn);
  });
}

function actualizarBotonTema(btn) {
  const oscuro = document.documentElement.getAttribute("data-tema") === "oscuro";
  btn.textContent = oscuro ? "\u2600\uFE0F Claro" : "\uD83C\uDF19 Oscuro";
}

// ---------- Geocoding: buscar municipio por nombre ----------
async function buscarMunicipios() {
  const q = document.getElementById("busqueda").value.trim();
  const cont = document.getElementById("resultados");

  if (q.length < 3) { cont.innerHTML = ""; return; }

  cont.innerHTML = '<p class="estado">Buscando municipios...</p>';

  const url = GEOCODING_URL + "?name=" + encodeURIComponent(q) +
    "&count=8&language=es&country=CO";

  try {
    const resp = await fetch(url);
    const data = await resp.json();
    const lista = (data.results || []).filter(r => r.country_code === "CO");

    if (lista.length === 0) {
      cont.innerHTML = '<p class="estado">Sin resultados en Colombia para "' + escapar(q) + '".</p>';
      return;
    }

    cont.innerHTML = lista.map(function (r) {
      const depto = r.admin1 || "";
      return '<button type="button" class="resultado" ' +
        'data-lat="' + r.latitude + '" data-lon="' + r.longitude + '" ' +
        'data-nombre="' + escapar(r.name) + (depto ? ", " + escapar(depto) : "") + '">' +
        '<strong>' + escapar(r.name) + '</strong>' +
        (depto ? '<span>' + escapar(depto) + '</span>' : '') +
        '</button>';
    }).join("");

    cont.querySelectorAll(".resultado").forEach(function (btn) {
      btn.addEventListener("click", function () {
        consultarClima(btn.dataset.nombre, btn.dataset.lat, btn.dataset.lon);
      });
    });
  } catch (e) {
    cont.innerHTML = '<p class="estado error">No se pudo conectar con el buscador. Revise su conexion.</p>';
  }
}

// ---------- Geolocalizacion del navegador ----------
function usarMiUbicacion() {
  const caja = cajaAlerta();
  if (!navigator.geolocation) {
    caja.mostrar("medio", "Ubicacion no disponible", "Su navegador no permite geolocalizacion. Use el buscador.");
    return;
  }
  caja.cargando("Obteniendo su ubicacion...");
  navigator.geolocation.getCurrentPosition(
    function (pos) {
      const lat = pos.coords.latitude.toFixed(4);
      const lon = pos.coords.longitude.toFixed(4);
      consultarClima("Su ubicacion actual", lat, lon);
      centrarMapaEnUsuario(lat, lon);
    },
    () => caja.mostrar("medio", "Permiso denegado", "No se concedio acceso a la ubicacion. Use el buscador.")
  );
}

// Centra el mapa en la ubicacion del usuario y marca su posicion.
function centrarMapaEnUsuario(lat, lon) {
  if (!MAPA) return;
  const p = [parseFloat(lat), parseFloat(lon)];
  MAPA.setView(p, 9); // zoom a nivel departamento/ciudad
  if (marcadorUsuario) { MAPA.removeLayer(marcadorUsuario); }
  marcadorUsuario = L.marker(p).addTo(MAPA).bindPopup("<b>Su ubicacion</b>").openPopup();
  // Lleva la vista al mapa para que se vea el cambio.
  document.getElementById("mapa").scrollIntoView({ behavior: "smooth", block: "center" });
}

// ---------- Forecast: clima real por coordenadas ----------
async function consultarClima(nombre, lat, lon) {
  const caja = cajaAlerta();
  caja.cargando("Consultando clima de " + nombre + "...");

  const url = FORECAST_URL + "?latitude=" + lat + "&longitude=" + lon +
    "&current=temperature_2m,precipitation,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum" +
    "&forecast_days=7&timezone=America%2FBogota";

  try {
    const resp = await fetch(url);
    const data = await resp.json();
    clasificarYpintar(nombre, data);
    pintarPronostico(data);
  } catch (e) {
    caja.mostrar("alto", "Error de conexion", "No se pudo obtener el clima. Intente de nuevo.");
  }
}

// ---------- Pronostico de 7 dias ----------
const CODIGOS_WMO = {
  0: ["Despejado", "\u2600\uFE0F"], 1: ["Mayormente despejado", "\uD83C\uDF24\uFE0F"],
  2: ["Parcialmente nublado", "\u26C5"], 3: ["Nublado", "\u2601\uFE0F"],
  45: ["Niebla", "\uD83C\uDF2B\uFE0F"], 48: ["Niebla con escarcha", "\uD83C\uDF2B\uFE0F"],
  51: ["Llovizna ligera", "\uD83C\uDF26\uFE0F"], 53: ["Llovizna", "\uD83C\uDF26\uFE0F"], 55: ["Llovizna intensa", "\uD83C\uDF26\uFE0F"],
  61: ["Lluvia ligera", "\uD83C\uDF27\uFE0F"], 63: ["Lluvia", "\uD83C\uDF27\uFE0F"], 65: ["Lluvia fuerte", "\uD83C\uDF27\uFE0F"],
  80: ["Chubascos", "\uD83C\uDF26\uFE0F"], 81: ["Chubascos fuertes", "\uD83C\uDF27\uFE0F"], 82: ["Chubascos violentos", "\u26C8\uFE0F"],
  95: ["Tormenta", "\u26C8\uFE0F"], 96: ["Tormenta con granizo", "\u26C8\uFE0F"], 99: ["Tormenta fuerte con granizo", "\u26C8\uFE0F"]
};
const DIAS_SEMANA = ["Dom", "Lun", "Mar", "Mie", "Jue", "Vie", "Sab"];

function pintarPronostico(data) {
  const sec = document.getElementById("pronostico-seccion");
  const cont = document.getElementById("pronostico");
  const d = data.daily;
  if (!d || !d.time) { sec.style.display = "none"; return; }

  sec.style.display = "block";
  cont.innerHTML = d.time.map(function (iso, i) {
    const fecha = new Date(iso + "T00:00:00");
    const dia = (i === 0) ? "Hoy" : DIAS_SEMANA[fecha.getDay()];
    const cod = CODIGOS_WMO[d.weather_code[i]] || ["\u2014", ""];
    const lluvia = d.precipitation_sum[i];
    const clase = lluvia >= 20 ? "dia-alto" : lluvia >= 5 ? "dia-medio" : "dia-bajo";
    return '<div class="dia ' + clase + '">' +
      '<p class="dia-nombre">' + dia + '</p>' +
      '<p class="dia-fecha">' + iso.slice(5) + '</p>' +
      '<p class="dia-icono">' + cod[1] + '</p>' +
      '<p class="dia-desc">' + cod[0] + '</p>' +
      '<p class="dia-temp"><b>' + Math.round(d.temperature_2m_max[i]) + '&deg;</b> / ' +
        Math.round(d.temperature_2m_min[i]) + '&deg;</p>' +
      '<p class="dia-lluvia">' + lluvia.toFixed(1) + ' mm</p>' +
      '</div>';
  }).join("");
}

// ---------- Mapa de Colombia con alertas ----------
// Una ciudad representativa por departamento (lat, lon).
const PUNTOS_MAPA = [
  ["Leticia", -4.215, -69.941], ["Medellin", 6.244, -75.581], ["Arauca", 7.084, -70.759],
  ["Barranquilla", 10.968, -74.781], ["Cartagena", 10.391, -75.479], ["Tunja", 5.535, -73.368],
  ["Manizales", 5.070, -75.520], ["Florencia", 1.614, -75.606], ["Yopal", 5.338, -72.395],
  ["Popayan", 2.444, -76.614], ["Valledupar", 10.463, -73.253], ["Quibdo", 5.694, -76.658],
  ["Monteria", 8.748, -75.881], ["Bogota", 4.711, -74.072], ["Inirida", 3.865, -67.924],
  ["San Jose del Guaviare", 2.572, -72.639], ["Neiva", 2.936, -75.280], ["Riohacha", 11.544, -72.907],
  ["Santa Marta", 11.241, -74.199], ["Villavicencio", 4.142, -73.629], ["Pasto", 1.214, -77.278],
  ["Cucuta", 7.894, -72.504], ["Mocoa", 1.150, -76.647], ["Armenia", 4.535, -75.681],
  ["Pereira", 4.814, -75.695], ["San Andres", 12.584, -81.701], ["Bucaramanga", 7.120, -73.126],
  ["Sincelejo", 9.304, -75.397], ["Ibague", 4.439, -75.232], ["Cali", 3.452, -76.532],
  ["Mitu", 1.197, -70.173], ["Puerto Carreno", 6.189, -67.486]
];

let mapaCargado = false;
let MAPA = null;            // instancia Leaflet, accesible desde geolocalizacion
let marcadorUsuario = null; // marcador de "mi ubicacion"

async function cargarMapa() {
  if (mapaCargado) return;
  mapaCargado = true;

  const map = L.map("mapa").setView([4.6, -74.1], 5);
  MAPA = map;
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
    maxZoom: 12
  }).addTo(map);

  const estado = document.getElementById("mapa-estado");
  estado.textContent = "Consultando el clima de los 32 departamentos...";

  // Consultas en lotes pequenos para no saturar.
  let hechos = 0;
  for (const [nombre, lat, lon] of PUNTOS_MAPA) {
    try {
      const url = FORECAST_URL + "?latitude=" + lat + "&longitude=" + lon +
        "&daily=precipitation_sum&forecast_days=1&timezone=America%2FBogota";
      const resp = await fetch(url);
      const data = await resp.json();
      const lluvia = (data.daily && data.daily.precipitation_sum) ? data.daily.precipitation_sum[0] : 0;
      const nivel = lluvia >= 20 ? "alto" : lluvia >= 5 ? "medio" : "bajo";
      const color = nivel === "alto" ? "#b23b1e" : nivel === "medio" ? "#b8860b" : "#2f7d46";

      L.circleMarker([lat, lon], {
        radius: 8, color: "#fff", weight: 1.5, fillColor: color, fillOpacity: 0.9
      }).addTo(map).bindPopup(
        "<b>" + nombre + "</b><br>" + NIVELES[nivel].titulo +
        "<br>Lluvia hoy: " + lluvia.toFixed(1) + " mm"
      );
    } catch (e) { /* omite un punto que falle */ }
    hechos++;
    estado.textContent = "Cargando alertas del mapa (" + hechos + "/" + PUNTOS_MAPA.length + ")...";
  }
  estado.textContent = "Mapa actualizado con el riesgo de hoy por departamento.";
}

function clasificarYpintar(nombre, data) {
  const cur = data.current || {};
  const temp = Math.round(cur.temperature_2m);
  const viento = Math.round(cur.wind_speed_10m || 0);
  const lluviaDia = (data.daily && data.daily.precipitation_sum)
    ? data.daily.precipitation_sum[0] : 0;

  let nivel = "bajo";
  let fenomeno = "Condiciones estables";
  let recomendacion = "No se identifican amenazas climaticas significativas.";

  if (lluviaDia >= UMBRAL_LLUVIA_ALTA) {
    nivel = "alto";
    fenomeno = "Precipitacion intensa";
    recomendacion = "Alta probabilidad de inundacion o deslizamiento. Evite riberas y laderas; atienda avisos oficiales.";
  } else if (lluviaDia >= UMBRAL_LLUVIA_MEDIA) {
    nivel = "medio";
    fenomeno = "Precipitacion moderada";
    recomendacion = "Se esperan lluvias. Conduzca con precaucion y prevea retrasos.";
  }
  if (viento >= UMBRAL_VIENTO) {
    nivel = (nivel === "bajo") ? "medio" : nivel;
    fenomeno += " / Vientos fuertes";
    recomendacion += " Asegure estructuras y objetos sueltos.";
  }

  const caja = cajaAlerta();
  caja.render(nivel,
    '<p class="dato-fenomeno">' + fenomeno + " - " + escapar(nombre) + '</p>' +
    '<dl class="metricas">' +
      '<div><dt>Temperatura</dt><dd>' + temp + ' &deg;C</dd></div>' +
      '<div><dt>Viento</dt><dd>' + viento + ' km/h</dd></div>' +
      '<div><dt>Lluvia prevista (24 h)</dt><dd>' + lluviaDia.toFixed(1) + ' mm</dd></div>' +
    '</dl>' +
    '<p class="recomendacion">' + recomendacion + '</p>' +
    '<p class="fuente">Fuente: Open-Meteo (datos en tiempo real)</p>'
  );
}

// ---------- Utilidad de caja de alerta ----------
function cajaAlerta() {
  const el = document.getElementById("alerta");
  return {
    cargando(msg) {
      el.style.display = "block";
      el.style.background = "#eef2f7";
      el.style.borderLeftColor = "#34506e";
      el.style.color = "#263238";
      el.innerHTML = '<p class="estado">' + escapar(msg) + '</p>';
    },
    mostrar(nivel, titulo, texto) {
      this.render(nivel, '<h3>' + escapar(titulo) + '</h3><p>' + escapar(texto) + '</p>');
    },
    render(nivel, html) {
      const n = NIVELES[nivel];
      el.style.display = "block";
      el.style.background = n.fondo;
      el.style.borderLeftColor = n.borde;
      el.style.color = n.texto;
      el.innerHTML = '<p class="nivel-titulo">' + n.titulo + '</p>' + html;
    }
  };
}

// ---------- Reportes ciudadanos (persistencia local) ----------
function leerReportes() {
  try { return JSON.parse(localStorage.getItem("preve_reportes") || "[]"); }
  catch (e) { return []; }
}

function guardarReporte(ev) {
  ev.preventDefault();
  const lugar = document.getElementById("r-lugar").value.trim();
  const texto = document.getElementById("r-texto").value.trim();
  if (!lugar || !texto) return;

  const lista = leerReportes();
  const ahora = new Date();
  lista.unshift({
    lugar,
    texto,
    fecha: ahora.toLocaleDateString("es-CO") + " " +
           ahora.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })
  });
  localStorage.setItem("preve_reportes", JSON.stringify(lista.slice(0, 30)));
  ev.target.reset();
  pintarReportes();
}

function pintarReportes() {
  const cont = document.getElementById("lista-reportes");
  const lista = leerReportes();
  if (lista.length === 0) {
    cont.innerHTML = '<p class="estado">Aun no hay reportes registrados en este dispositivo.</p>';
    return;
  }
  cont.innerHTML = lista.map(r =>
    '<article class="reporte">' +
      '<p class="r-lugar">' + escapar(r.lugar) + '</p>' +
      '<p class="r-texto">' + escapar(r.texto) + '</p>' +
      '<p class="r-fecha">' + escapar(r.fecha) + '</p>' +
    '</article>'
  ).join("");
}

// Saneamiento basico contra inyeccion de HTML.
function escapar(txt) {
  const d = document.createElement("div");
  d.textContent = txt == null ? "" : String(txt);
  return d.innerHTML;
}

window.addEventListener("DOMContentLoaded", iniciar);
