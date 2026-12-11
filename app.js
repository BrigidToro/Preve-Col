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

// Departamentos con sus municipios principales [nombre, lat, lon].
// Departamentos con su codigo DIVIPOLA (DANE). Los municipios se cargan en vivo
// desde datos.gov.co, de modo que aparecen TODOS los municipios del pais (1.103).
const DEPTO_CODIGO = {
  "Amazonas": "91", "Antioquia": "05", "Arauca": "81", "Atlántico": "08",
  "Bolívar": "13", "Boyacá": "15", "Caldas": "17", "Caquetá": "18",
  "Casanare": "85", "Cauca": "19", "Cesar": "20", "Chocó": "27",
  "Córdoba": "23", "Cundinamarca": "25", "Guainía": "94", "Guaviare": "95",
  "Huila": "41", "La Guajira": "44", "Magdalena": "47", "Meta": "50",
  "Nariño": "52", "Norte de Santander": "54", "Putumayo": "86", "Quindío": "63",
  "Risaralda": "66", "San Andrés y Providencia": "88", "Santander": "68",
  "Sucre": "70", "Tolima": "73", "Valle del Cauca": "76", "Vaupés": "97", "Vichada": "99"
};
// Bogotá D.C. tiene codigo propio (11) en DIVIPOLA.
DEPTO_CODIGO["Bogotá D.C."] = "11";

const DIVIPOLA_URL = "https://www.datos.gov.co/resource/gdxc-w37w.json";

// Cache de municipios ya consultados, por codigo de departamento.
const cacheMunicipios = {};

// Convierte "5,789315" (coma decimal del gobierno) a numero 5.789315.
function numCoord(s) { return parseFloat(String(s).replace(",", ".")); }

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

  // Filtro por departamento -> municipio
  const selDepto = document.getElementById("depto");
  Object.keys(DEPTO_CODIGO).sort().forEach(function (nombre) {
    const op = document.createElement("option");
    op.value = nombre; op.textContent = nombre;
    selDepto.appendChild(op);
  });
  selDepto.addEventListener("change", llenarMunicipios);
  document.getElementById("municipio").addEventListener("change", function () {
    const sel = this.selectedOptions[0];
    if (sel && sel.value) {
      const [lat, lon] = sel.value.split(",");
      consultarClima(sel.textContent + ", " + selDepto.value, lat, lon);
    }
  });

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

// ---------- Filtro departamento -> municipio (TODOS, desde datos.gov.co) ----------
async function llenarMunicipios() {
  const depto = document.getElementById("depto").value;
  const sel = document.getElementById("municipio");
  sel.innerHTML = '<option value="">— Seleccione un municipio —</option>';
  if (!depto) { sel.disabled = true; return; }

  const cod = DEPTO_CODIGO[depto];
  sel.disabled = true;

  // Usa cache si ya se cargaron.
  if (cacheMunicipios[cod]) {
    poblarSelectMunicipios(sel, cacheMunicipios[cod]);
    return;
  }

  sel.innerHTML = '<option value="">Cargando municipios...</option>';
  try {
    const url = DIVIPOLA_URL + "?cod_dpto=" + cod +
      "&$select=nom_mpio,latitud,longitud&$order=nom_mpio&$limit=200";
    const resp = await fetch(url);
    const filas = await resp.json();
    const lista = filas
      .map(f => [f.nom_mpio, numCoord(f.latitud), numCoord(f.longitud)])
      .filter(m => !isNaN(m[1]) && !isNaN(m[2]));
    cacheMunicipios[cod] = lista;
    poblarSelectMunicipios(sel, lista);
  } catch (e) {
    sel.innerHTML = '<option value="">No se pudieron cargar los municipios</option>';
    sel.disabled = false;
  }
}

function poblarSelectMunicipios(sel, lista) {
  sel.innerHTML = '<option value="">— Seleccione un municipio (' + lista.length + ') —</option>';
  lista.forEach(function (m) {
    const op = document.createElement("option");
    op.value = m[1] + "," + m[2];
    op.textContent = capitalizar(m[0]);
    sel.appendChild(op);
  });
  sel.disabled = false;
}

// "MEDELLÍN" -> "Medellín" para que se vea mejor.
function capitalizar(txt) {
  return String(txt).toLowerCase().replace(/(^|\s|-)([a-záéíóúñ])/g,
    (m, sep, c) => sep + c.toUpperCase());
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
    "&current=temperature_2m,precipitation,cloud_cover,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max" +
    "&forecast_days=7&timezone=America%2FBogota";

  try {
    const resp = await fetch(url);
    const data = await resp.json();
    clasificarYpintar(nombre, data);
    pintarPronostico(data);
    pintarCapasMapa(nombre, lat, lon, data);
  } catch (e) {
    caja.mostrar("alto", "Error de conexion", "No se pudo obtener el clima. Intente de nuevo.");
  }
}

// ---------- Capas visuales del mapa: nubes y calor ----------
let capaNubes = null;
let capaCalor = null;
let marcadorConsulta = null;

function pintarCapasMapa(nombre, lat, lon, data) {
  if (!MAPA) return;
  const p = [parseFloat(lat), parseFloat(lon)];
  const cur = data.current || {};
  const temp = cur.temperature_2m;               // grados C
  const lluvia = (data.daily && data.daily.precipitation_sum) ? data.daily.precipitation_sum[0] : 0;

  // Limpiar capas previas
  [capaNubes, capaCalor, marcadorConsulta].forEach(c => { if (c) MAPA.removeLayer(c); });

  // --- Capa de CALOR: halo cuyo color va de amarillo (fresco) a rojo (calor) ---
  const colorCalor = colorPorTemperatura(temp);
  capaCalor = L.circle(p, {
    radius: 22000, stroke: false, fillColor: colorCalor, fillOpacity: 0.28
  }).addTo(MAPA);

  // --- Capa de NUBES/LLUVIA: circulo claro (seco) a azul oscuro (mucha lluvia) ---
  const colorNube = colorPorLluvia(lluvia);
  capaNubes = L.circle(p, {
    radius: 11000, color: "#ffffff", weight: 1,
    fillColor: colorNube, fillOpacity: 0.55
  }).addTo(MAPA);

  // Marcador central con el dato
  marcadorConsulta = L.marker(p).addTo(MAPA).bindPopup(
    "<b>" + escaparHtmlPopup(nombre) + "</b><br>" +
    Math.round(temp) + " &deg;C &middot; " + lluvia.toFixed(1) + " mm de lluvia"
  ).openPopup();

  MAPA.flyTo(p, 9, { duration: 1.2 }); // acercamiento suave al municipio
  document.getElementById("mapa").scrollIntoView({ behavior: "smooth", block: "center" });
}

// Escala de calor: < 10 azulado, 10-20 amarillo, 20-28 naranja, > 28 rojo.
function colorPorTemperatura(t) {
  if (t == null) return "#f6c453";
  if (t < 10) return "#6ea8fe";
  if (t < 18) return "#ffe08a";
  if (t < 24) return "#ffb454";
  if (t < 30) return "#ff7a45";
  return "#e4572e";
}

// Escala de lluvia: seco claro -> mucha lluvia azul oscuro.
function colorPorLluvia(mm) {
  if (mm < 1)  return "#eaf2fb";
  if (mm < 5)  return "#b9d4f1";
  if (mm < 10) return "#7bb0e0";
  if (mm < 20) return "#4484c9";
  return "#1f4e9c";
}

function escaparHtmlPopup(txt) {
  const d = document.createElement("div");
  d.textContent = txt == null ? "" : String(txt);
  return d.innerHTML;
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
      (d.precipitation_probability_max ?
        '<p class="dia-prob">💧 ' + d.precipitation_probability_max[i] + '%</p>' : '') +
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
let baseClaro = null;       // mapa base normal
let baseOscuro = null;      // mapa base oscuro (resalta nubes del satelite)
const LIMITES_COLOMBIA = L.latLngBounds([-4.3, -79.1], [13.5, -66.8]);

// Cambia el fondo del mapa segun si el satelite esta encendido.
function fondoOscuro(activar) {
  if (!MAPA || !baseClaro || !baseOscuro) return;
  if (activar) {
    if (MAPA.hasLayer(baseClaro)) MAPA.removeLayer(baseClaro);
    if (!MAPA.hasLayer(baseOscuro)) baseOscuro.addTo(MAPA);
    baseOscuro.bringToBack();
  } else {
    if (MAPA.hasLayer(baseOscuro)) MAPA.removeLayer(baseOscuro);
    if (!MAPA.hasLayer(baseClaro)) baseClaro.addTo(MAPA);
    baseClaro.bringToBack();
  }
}

async function cargarMapa() {
  if (mapaCargado) return;
  mapaCargado = true;

  const map = L.map("mapa");
  MAPA = map;
  // Mapa base claro (normal) y mapa base oscuro (para resaltar las nubes del satelite).
  baseClaro = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap", maxZoom: 12
  });
  baseOscuro = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    attribution: "&copy; OpenStreetMap, &copy; CARTO", maxZoom: 12
  });
  // Arranca en oscuro porque el satelite se enciende solo (nubes blancas resaltan).
  baseOscuro.addTo(map);

  // Encuadra TODO Colombia al abrir.
  map.fitBounds(LIMITES_COLOMBIA);

  // Satelite GOES: nubes reales de todo Colombia, se enciende solo.
  prepararSatelite(map);

  // Radar RainViewer (activable; cubre solo donde hay radar).
  prepararRadar(map);

  // La malla de intensidad de lluvia queda disponible por su boton (no se enciende sola,
  // para no tapar la imagen de satelite).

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

      const marcador = L.circleMarker([lat, lon], {
        radius: 7, color: "#fff", weight: 2, fillColor: color, fillOpacity: 0.95, pane: "markerPane"
      }).addTo(map).bindPopup(
        "<b>" + nombre + "</b><br>" + NIVELES[nivel].titulo +
        "<br>Lluvia hoy: " + lluvia.toFixed(1) + " mm"
      );
      marcador.bringToFront();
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
  const nubes = Math.round(cur.cloud_cover || 0);
  const lluviaDia = (data.daily && data.daily.precipitation_sum)
    ? data.daily.precipitation_sum[0] : 0;
  const probLluvia = (data.daily && data.daily.precipitation_probability_max)
    ? data.daily.precipitation_probability_max[0] : 0;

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
      '<div><dt>Nubosidad</dt><dd>' + nubes + ' %</dd></div>' +
      '<div><dt>Prob. de lluvia</dt><dd>' + probLluvia + ' %</dd></div>' +
      '<div><dt>Lluvia prevista (24 h)</dt><dd>' + lluviaDia.toFixed(1) + ' mm</dd></div>' +
      '<div><dt>Viento</dt><dd>' + viento + ' km/h</dd></div>' +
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

// ---------- Capa de SATELITE real GOES-19 (nubes como se ven desde el espacio) ----------
let capaSatelite = null;
let sateliteActivo = false;
let tempSatelite = null;
const SAT_PRODUCTO = "G19-ABI-FD-geo-color";

async function prepararSatelite(map) {
  const btn = document.getElementById("btn-satelite");
  if (!btn) return;
  // Se enciende solo al abrir, para ver las nubes reales de todo Colombia.
  activarSatelite(map, btn).catch(() => {});
  btn.addEventListener("click", function () {
    if (sateliteActivo) {
      if (capaSatelite) { map.removeLayer(capaSatelite); capaSatelite = null; }
      if (tempSatelite) { clearInterval(tempSatelite); tempSatelite = null; }
      sateliteActivo = false;
      fondoOscuro(false); // vuelve el mapa claro normal
      btn.classList.remove("activo");
      btn.textContent = "Satélite de nubes (GOES)";
    } else {
      activarSatelite(map, btn).catch(() => {});
    }
  });
}

async function activarSatelite(map, btn) {
  btn.textContent = "Cargando satélite...";
  try {
    // URL SIN fecha: RealEarth sirve siempre la imagen mas reciente.
    // El parametro ?_ fuerza a no usar cache del navegador al refrescar.
    const url = "https://realearth.ssec.wisc.edu/tiles/" + SAT_PRODUCTO +
      "/{z}/{x}/{y}.png?_=" + Date.now();
    const nueva = L.tileLayer(url, {
      opacity: 1, maxNativeZoom: 8, maxZoom: 12,
      attribution: "Satélite: GOES-19 / SSEC Wisconsin"
    }).addTo(map);
    nueva.bringToFront();
    const anterior = capaSatelite;
    capaSatelite = nueva;
    if (anterior) map.removeLayer(anterior);
    sateliteActivo = true;
    fondoOscuro(true); // fondo oscuro para que las nubes blancas resalten
    btn.classList.add("activo");
    btn.textContent = "Ocultar satélite de nubes";
    // Se actualiza solo cada 10 minutos recargando la capa.
    if (!tempSatelite) {
      tempSatelite = setInterval(function () {
        if (sateliteActivo) activarSatelite(map, btn).catch(() => {});
      }, 10 * 60 * 1000);
    }
  } catch (e) {
    btn.textContent = "Satélite de nubes (GOES)";
  }
}

// ---------- Capa de radar real (RainViewer) ----------
let capaRadar = null;
let radarActivo = false;

async function prepararRadar(map) {
  const btn = document.getElementById("btn-radar");
  if (!btn) return;

  btn.addEventListener("click", function () {
    if (radarActivo) {
      if (capaRadar) { map.removeLayer(capaRadar); capaRadar = null; }
      radarActivo = false;
      btn.classList.remove("activo");
      btn.textContent = "Radar de nubes (satélite)";
    } else {
      activarRadar(map, btn).catch(() => {});
    }
  });
}

async function activarRadar(map, btn) {
  btn.textContent = "Cargando radar...";
  try {
    const resp = await fetch("https://api.rainviewer.com/public/weather-maps.json");
    const meta = await resp.json();
    const frames = (meta.radar && meta.radar.past) || [];
    if (frames.length === 0) throw new Error("sin datos de radar");
    const ultimo = frames[frames.length - 1]; // cuadro mas reciente
    const url = meta.host + ultimo.path + "/256/{z}/{x}/{y}/4/1_1.png";
    capaRadar = L.tileLayer(url, {
      opacity: 0.7, attribution: "Radar: RainViewer", maxZoom: 12
    }).addTo(map);
    radarActivo = true;
    btn.classList.add("activo");
    btn.textContent = "Ocultar radar de nubes";
  } catch (e) {
    btn.textContent = "Radar de nubes (satélite)";
  }
}

// ---------- Botones para prender/apagar mis capas locales ----------
function configurarCapas() {
  const bPais = document.getElementById("btn-pais");
  if (bPais) bPais.addEventListener("click", function () {
    if (MAPA) MAPA.flyToBounds(LIMITES_COLOMBIA, { duration: 1.2 });
  });

  const bNubes = document.getElementById("btn-nubes-pais");
  if (bNubes) bNubes.addEventListener("click", function () {
    if (MAPA) cargarNubesPais(MAPA, bNubes).catch(() => {});
  });

  const bSismos = document.getElementById("btn-sismos");
  if (bSismos) bSismos.addEventListener("click", function () {
    if (MAPA) cargarSismos(MAPA, bSismos).catch(() => {});
  });

  const bDesliz = document.getElementById("btn-deslizamientos");
  if (bDesliz) bDesliz.addEventListener("click", function () {
    if (MAPA) cargarDeslizamientos(MAPA, bDesliz).catch(() => {});
  });

  const bCalor = document.getElementById("btn-calor");
  const bLluvia = document.getElementById("btn-lluvia-capa");
  // El boton de calor ahora muestra el MAPA DE CALOR de todo Colombia.
  if (bCalor) bCalor.addEventListener("click", function () {
    if (MAPA) cargarCalorPais(MAPA, bCalor).catch(() => {});
  });
  if (bLluvia) bLluvia.addEventListener("click", function () {
    toggleCapa(capaNubes, bLluvia, "Lluvia");
  });
}

function toggleCapa(capa, btn, etiqueta) {
  if (!MAPA || !capa) {
    alert("Primero elija un municipio para ver sus capas de " + etiqueta.toLowerCase() + ".");
    return;
  }
  if (MAPA.hasLayer(capa)) {
    MAPA.removeLayer(capa);
    btn.classList.remove("activo");
  } else {
    capa.addTo(MAPA);
    btn.classList.add("activo");
  }
}

// ====================================================================
//  CAPAS NACIONALES: nubes (malla), terremotos (USGS) y deslizamientos
// ====================================================================

let capaNubesPais = null;
let capaSismos = null;
let capaDeslizamientos = null;
let capaCalorPais = null;
let calorEncendido = false;
let tempCalor = null;

// Color por temperatura, estilo mapa del tiempo (amarillo -> rojo).
function colorTemperatura(t) {
  if (t == null) return "#cccccc";
  if (t < 8)   return "#4a90d9";   // muy frio - azul
  if (t < 14)  return "#8fc9e8";   // frio - celeste
  if (t < 18)  return "#fdf3b0";   // fresco - amarillo claro
  if (t < 22)  return "#fbdc6b";   // templado - amarillo
  if (t < 26)  return "#f6a04d";   // calido - naranja
  if (t < 30)  return "#ef6f45";   // caliente - naranja fuerte
  if (t < 34)  return "#e23b3b";   // muy caliente - rojo
  return "#b52b2b";                 // extremo - rojo oscuro
}

// Ciudades con etiqueta de temperatura sobre el mapa de calor.
const CIUDADES_ETIQUETA = [
  ["Bogotá", 4.711, -74.072], ["Medellín", 6.244, -75.581], ["Cali", 3.452, -76.532],
  ["Barranquilla", 10.968, -74.781], ["Cartagena", 10.391, -75.479], ["Cúcuta", 7.894, -72.504],
  ["Bucaramanga", 7.120, -73.126], ["Pereira", 4.814, -75.695], ["Santa Marta", 11.241, -74.199],
  ["Villavicencio", 4.142, -73.629], ["Montería", 8.748, -75.881], ["Pasto", 1.214, -77.278],
  ["Manizales", 5.070, -75.520], ["Ibagué", 4.439, -75.232], ["Neiva", 2.936, -75.280],
  ["Leticia", -4.215, -69.941], ["Yopal", 5.338, -72.395], ["Arauca", 7.084, -70.759]
];

async function cargarCalorPais(map, btn) {
  if (calorEncendido) {
    if (capaCalorPais) { map.removeLayer(capaCalorPais); capaCalorPais = null; }
    if (tempCalor) { clearInterval(tempCalor); tempCalor = null; }
    calorEncendido = false;
    btn.classList.remove("activo");
    btn.textContent = "Mapa de calor (todo Colombia)";
    return;
  }
  calorEncendido = true;
  btn.classList.add("activo");
  await dibujarCalorPais(map, btn);
  tempCalor = setInterval(function () {
    if (calorEncendido) dibujarCalorPais(map, btn).catch(() => {});
  }, 10 * 60 * 1000);
}

async function dibujarCalorPais(map, btn) {
  const rejilla = generarRejilla();
  const h = PASO_REJILLA / 2;
  const grupo = L.layerGroup();
  try {
    const LOTE = 200;
    for (let i = 0; i < rejilla.length; i += LOTE) {
      const trozo = rejilla.slice(i, i + LOTE);
      const lats = trozo.map(p => p[0].toFixed(2)).join(",");
      const lons = trozo.map(p => p[1].toFixed(2)).join(",");
      const url = FORECAST_URL + "?latitude=" + lats + "&longitude=" + lons +
        "&current=temperature_2m&timezone=America%2FBogota";
      const resp = await fetch(url);
      const data = await resp.json();
      const arr = Array.isArray(data) ? data : [data];
      arr.forEach(function (d, j) {
        const p = trozo[j];
        const t = d.current ? d.current.temperature_2m : null;
        if (t == null) return;
        L.rectangle([[p[0] - h, p[1] - h], [p[0] + h, p[1] + h]], {
          stroke: false, fillColor: colorTemperatura(t), fillOpacity: 0.55
        }).bindPopup(Math.round(t) + " °C").addTo(grupo);
      });
    }
    // Etiquetas de ciudades con su temperatura real.
    const latsC = CIUDADES_ETIQUETA.map(c => c[1]).join(",");
    const lonsC = CIUDADES_ETIQUETA.map(c => c[2]).join(",");
    const rc = await (await fetch(FORECAST_URL + "?latitude=" + latsC +
      "&longitude=" + lonsC + "&current=temperature_2m&timezone=America%2FBogota")).json();
    const arrC = Array.isArray(rc) ? rc : [rc];
    CIUDADES_ETIQUETA.forEach(function (c, i) {
      const t = arrC[i] && arrC[i].current ? Math.round(arrC[i].current.temperature_2m) : "?";
      L.marker([c[1], c[2]], {
        icon: L.divIcon({
          className: "etiqueta-temp",
          html: '<span class="et-ciudad">' + c[0] + '</span><span class="et-grados">' + t + '°</span>',
          iconSize: [0, 0]
        })
      }).addTo(grupo);
    });

    const anterior = capaCalorPais;
    capaCalorPais = grupo.addTo(map);
    if (anterior) map.removeLayer(anterior);
    btn.textContent = "Mapa de calor (actualiza 10 min)";
  } catch (e) {
    btn.textContent = "Mapa de calor (reintentar)";
  }
}

// --- 1) LLUVIA en todo Colombia: malla densa coloreada por INTENSIDAD de lluvia ---
// Open-Meteo da lluvia en cualquier punto, asi que cubre TODO el pais (sin huecos
// como el radar). Rejilla cada ~0.5 grados.
const PASO_REJILLA = 1.0; // ~1 grado: cubre todo el pais sin exceder el limite de la API
function generarRejilla() {
  const puntos = [];
  for (let lat = -4.0; lat <= 13.0; lat += PASO_REJILLA) {
    for (let lon = -79.0; lon <= -67.0; lon += PASO_REJILLA) {
      puntos.push([lat, lon]);
    }
  }
  return puntos;
}

// Color segun intensidad de lluvia (mm/h actuales), estilo radar meteorologico.
function colorIntensidadLluvia(mm) {
  if (mm <= 0)    return null;        // sin lluvia: no se pinta
  if (mm < 0.5)   return "#a8e6a3";   // muy ligera - verde claro
  if (mm < 2)     return "#4fb04f";   // ligera - verde
  if (mm < 5)     return "#f2d24b";   // moderada - amarillo
  if (mm < 10)    return "#f0932b";   // fuerte - naranja
  if (mm < 20)    return "#e4572e";   // muy fuerte - rojo
  return "#8e1b8e";                    // torrencial - violeta
}

// Palabra para la intensidad de lluvia.
function intensidadTexto(mm) {
  if (mm <= 0)   return "sin lluvia";
  if (mm < 0.5)  return "muy ligera";
  if (mm < 2)    return "ligera";
  if (mm < 5)    return "moderada";
  if (mm < 10)   return "fuerte";
  if (mm < 20)   return "muy fuerte";
  return "torrencial";
}

// Contenido del popup de una celda: estado ahora + boton "cuando llueve".
function textoCelda(lat, lon, pr, cc) {
  const id = "cel_" + String(lat).replace(/[.\-]/g, "") + "_" + String(lon).replace(/[.\-]/g, "");
  const ahora = pr > 0
    ? "Lloviendo " + intensidadTexto(pr) + " (" + pr.toFixed(1) + " mm/h)"
    : "Nublado " + Math.round(cc) + "%, sin lluvia";
  // El boton consulta las proximas horas de ESA celda al tocarlo.
  return "<b>Estado:</b> " + ahora +
    '<br><button onclick="verProximaLluvia(' + lat + ',' + lon + ',\'' + id + '\')" ' +
    'style="margin-top:6px;cursor:pointer">¿Cuándo va a llover?</button>' +
    '<div id="' + id + '" style="margin-top:4px"></div>';
}

// Consulta las proximas 12 horas y dice cuando empieza la lluvia y su fuerza.
async function verProximaLluvia(lat, lon, id) {
  const caja = document.getElementById(id);
  if (caja) caja.textContent = "Consultando...";
  try {
    const url = FORECAST_URL + "?latitude=" + lat + "&longitude=" + lon +
      "&hourly=precipitation&forecast_hours=12&timezone=America%2FBogota";
    const resp = await fetch(url);
    const d = await resp.json();
    const horas = d.hourly.time;
    const mm = d.hourly.precipitation;
    let msg = "En las próximas 12 h no se espera lluvia. ☀️";
    for (let i = 0; i < mm.length; i++) {
      if (mm[i] >= 0.2) {
        const hh = horas[i].slice(11, 16);
        msg = "Llueve hacia las <b>" + hh + "</b> (" + intensidadTexto(mm[i]) + ", " + mm[i].toFixed(1) + " mm).";
        break;
      }
    }
    if (caja) caja.innerHTML = msg;
  } catch (e) {
    if (caja) caja.textContent = "No se pudo consultar.";
  }
}
// Expone la funcion para el onclick del popup.
window.verProximaLluvia = verProximaLluvia;

let nubesEncendidas = false;
let temporizadorNubes = null;

// Alterna la capa con el boton; arranca/detiene el refresco automatico.
async function cargarNubesPais(map, btn) {
  if (nubesEncendidas) {
    if (capaNubesPais) { map.removeLayer(capaNubesPais); capaNubesPais = null; }
    if (temporizadorNubes) { clearInterval(temporizadorNubes); temporizadorNubes = null; }
    nubesEncendidas = false;
    btn.classList.remove("activo");
    btn.textContent = "Nubes y lluvia (todo Colombia)";
    return;
  }
  nubesEncendidas = true;
  btn.classList.add("activo");
  await dibujarNubesPais(map, btn);
  // Se actualiza sola cada 10 minutos.
  temporizadorNubes = setInterval(function () {
    dibujarNubesPais(map, btn).catch(() => {});
  }, 10 * 60 * 1000);
}

// Dibuja (o redibuja) la malla de nubes y lluvia sobre todo Colombia.
async function dibujarNubesPais(map, btn) {
  const rejilla = generarRejilla();
  const h = PASO_REJILLA / 2;
  const grupo = L.layerGroup();
  try {
    const LOTE = 200;
    for (let i = 0; i < rejilla.length; i += LOTE) {
      const trozo = rejilla.slice(i, i + LOTE);
      const lats = trozo.map(p => p[0].toFixed(2)).join(",");
      const lons = trozo.map(p => p[1].toFixed(2)).join(",");
      const url = FORECAST_URL + "?latitude=" + lats + "&longitude=" + lons +
        "&current=precipitation,cloud_cover&timezone=America%2FBogota";
      const resp = await fetch(url);
      const data = await resp.json();
      const arr = Array.isArray(data) ? data : [data];
      arr.forEach(function (d, j) {
        const p = trozo[j];
        const cur = d.current || {};
        const pr = cur.precipitation || 0;
        const cc = cur.cloud_cover || 0;

        // SOL: si hay pocas nubes (< 40%), NO se pinta nada (cielo despejado).
        if (cc < 40 && pr <= 0) return;

        // 1) NUBES: celda gris segun nubosidad (solo si esta nublado).
        if (cc >= 40) {
          L.rectangle([[p[0] - h, p[1] - h], [p[0] + h, p[1] + h]], {
            stroke: false, fillColor: "#8e98a2",
            fillOpacity: 0.12 + (cc / 100) * 0.38
          }).bindPopup(textoCelda(p[0], p[1], pr, cc)).addTo(grupo);
        }
        // 2) LLUVIA: mancha de color encima, donde llueve.
        const color = colorIntensidadLluvia(pr);
        if (color) {
          const radio = 26000 + Math.min(pr, 20) * 2500;
          L.circle([p[0], p[1]], {
            radius: radio, stroke: false, fillColor: color,
            fillOpacity: 0.45 + Math.min(pr, 20) / 20 * 0.35
          }).bindPopup(textoCelda(p[0], p[1], pr, cc)).addTo(grupo);
        }
      });
    }
    // Cambia la capa vieja por la nueva sin parpadeo.
    const anterior = capaNubesPais;
    capaNubesPais = grupo.addTo(map);
    if (anterior) map.removeLayer(anterior);
    btn.textContent = "Nubes y lluvia (actualiza 10 min)";
  } catch (e) {
    btn.textContent = "Nubes y lluvia (reintentar)";
  }
}

// --- 2) TERREMOTOS reales (USGS, ultimos 30 dias cerca de Colombia) ---
async function cargarSismos(map, btn) {
  if (capaSismos) {
    if (map.hasLayer(capaSismos)) { map.removeLayer(capaSismos); btn.classList.remove("activo"); }
    else { capaSismos.addTo(map); btn.classList.add("activo"); }
    return;
  }
  btn.textContent = "Cargando sismos...";
  const desde = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const url = "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson" +
    "&starttime=" + desde + "&minlatitude=-5&maxlatitude=13.5" +
    "&minlongitude=-82&maxlongitude=-66&minmagnitude=2.5&orderby=time&limit=200";
  try {
    const resp = await fetch(url);
    const data = await resp.json();
    const grupo = L.layerGroup();
    (data.features || []).forEach(function (f) {
      const c = f.geometry.coordinates; // [lon, lat, prof]
      const mag = f.properties.mag;
      const r = Math.max(4, mag * 2.5);
      const color = mag >= 5 ? "#8e1b1b" : mag >= 4 ? "#d4572a" : "#e0a500";
      L.circleMarker([c[1], c[0]], {
        radius: r, color: "#fff", weight: 1, fillColor: color, fillOpacity: 0.75
      }).bindPopup(
        "<b>Sismo M " + mag + "</b><br>" + escaparHtmlPopup(f.properties.place) +
        "<br>Profundidad: " + c[2] + " km"
      ).addTo(grupo);
    });
    capaSismos = grupo.addTo(map);
    btn.classList.add("activo");
    btn.textContent = "Terremotos (USGS, 30 días)";
  } catch (e) {
    btn.textContent = "Terremotos (USGS, 30 días)";
  }
}

// --- 3) DESLIZAMIENTOS estimados por lluvia extrema en zonas montañosas ---
// Nota honesta: es una ESTIMACION por lluvia, no un sensor en vivo.
const ZONAS_LADERA = [
  ["Medellín y Valle de Aburrá", 6.244, -75.581], ["Manizales", 5.070, -75.520],
  ["Bucaramanga", 7.120, -73.126], ["Pasto", 1.214, -77.278], ["Mocoa", 1.150, -76.647],
  ["Popayán", 2.444, -76.614], ["Quibdó", 5.694, -76.658], ["Ibagué", 4.439, -75.232],
  ["Pereira", 4.814, -75.695], ["Cúcuta", 7.894, -72.504], ["Dosquebradas", 4.838, -75.676]
];

async function cargarDeslizamientos(map, btn) {
  if (capaDeslizamientos) {
    if (map.hasLayer(capaDeslizamientos)) { map.removeLayer(capaDeslizamientos); btn.classList.remove("activo"); }
    else { capaDeslizamientos.addTo(map); btn.classList.add("activo"); }
    return;
  }
  btn.textContent = "Analizando laderas...";
  const grupo = L.layerGroup();
  for (const [nombre, lat, lon] of ZONAS_LADERA) {
    try {
      const url = FORECAST_URL + "?latitude=" + lat + "&longitude=" + lon +
        "&daily=precipitation_sum&forecast_days=1&timezone=America%2FBogota";
      const resp = await fetch(url);
      const data = await resp.json();
      const lluvia = (data.daily && data.daily.precipitation_sum) ? data.daily.precipitation_sum[0] : 0;
      // Solo marca si hay lluvia relevante en zona de ladera.
      if (lluvia < 5) continue;
      const nivel = lluvia >= 20 ? "alto" : "medio";
      const color = nivel === "alto" ? "#6b3410" : "#b8742e";
      L.circle([lat, lon], {
        radius: 15000, color: color, weight: 2, dashArray: "6 6",
        fillColor: color, fillOpacity: 0.2
      }).bindPopup(
        "<b>Riesgo de deslizamiento: " + (nivel === "alto" ? "ALTO" : "medio") + "</b><br>" +
        nombre + "<br>Lluvia hoy: " + lluvia.toFixed(1) + " mm<br>" +
        "<i>Estimación por lluvia en zona de ladera.</i>"
      ).addTo(grupo);
    } catch (e) { /* omite */ }
  }
  capaDeslizamientos = grupo.addTo(map);
  btn.classList.add("activo");
  btn.textContent = "Posibles deslizamientos";
}

window.addEventListener("DOMContentLoaded", function () {
  iniciar();
  configurarCapas();
});
