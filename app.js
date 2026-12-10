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
const DEPARTAMENTOS = {
  "Amazonas":[["Leticia",-4.215,-69.941],["Puerto Nariño",-3.772,-70.358]],
  "Antioquia":[["Medellín",6.244,-75.581],["Bello",6.337,-75.558],["Itagüí",6.184,-75.599],["Rionegro",6.155,-75.374],["Apartadó",7.883,-76.625],["Turbo",8.094,-76.728]],
  "Arauca":[["Arauca",7.084,-70.759],["Tame",6.460,-71.740],["Saravena",6.955,-71.873]],
  "Atlántico":[["Barranquilla",10.968,-74.781],["Soledad",10.917,-74.767],["Malambo",10.859,-74.774],["Sabanalarga",10.630,-74.922]],
  "Bolívar":[["Cartagena",10.391,-75.479],["Magangué",9.241,-74.754],["Turbaco",10.330,-75.414],["El Carmen de Bolívar",9.717,-75.121]],
  "Boyacá":[["Tunja",5.535,-73.368],["Duitama",5.824,-73.033],["Sogamoso",5.714,-72.930],["Chiquinquirá",5.617,-73.818]],
  "Caldas":[["Manizales",5.070,-75.520],["La Dorada",5.449,-74.665],["Chinchiná",4.983,-75.606],["Villamaría",5.043,-75.515]],
  "Caquetá":[["Florencia",1.614,-75.606],["San Vicente del Caguán",2.113,-74.768]],
  "Casanare":[["Yopal",5.338,-72.395],["Aguazul",5.173,-72.548],["Villanueva",4.610,-72.928]],
  "Cauca":[["Popayán",2.444,-76.614],["Santander de Quilichao",3.011,-76.485],["Puerto Tejada",3.233,-76.419]],
  "Cesar":[["Valledupar",10.463,-73.253],["Aguachica",8.309,-73.616],["Bosconia",9.975,-73.891]],
  "Chocó":[["Quibdó",5.694,-76.658],["Istmina",5.159,-76.684],["Bahía Solano",6.223,-77.401]],
  "Córdoba":[["Montería",8.748,-75.881],["Lorica",9.242,-75.814],["Cereté",8.885,-75.792],["Sahagún",8.947,-75.445]],
  "Cundinamarca":[["Bogotá",4.711,-74.072],["Soacha",4.579,-74.217],["Zipaquirá",5.027,-74.005],["Facatativá",4.816,-74.355],["Fusagasugá",4.336,-74.364],["Girardot",4.304,-74.803]],
  "Guainía":[["Inírida",3.865,-67.924]],
  "Guaviare":[["San José del Guaviare",2.572,-72.639]],
  "Huila":[["Neiva",2.936,-75.280],["Pitalito",1.853,-76.051],["Garzón",2.197,-75.627],["La Plata",2.393,-75.891]],
  "La Guajira":[["Riohacha",11.544,-72.907],["Maicao",11.378,-72.239],["Uribia",11.714,-72.266],["Fonseca",10.886,-72.849]],
  "Magdalena":[["Santa Marta",11.241,-74.199],["Ciénaga",11.007,-74.247],["Fundación",10.520,-74.189],["El Banco",9.004,-73.975]],
  "Meta":[["Villavicencio",4.142,-73.629],["Acacías",3.990,-73.772],["Granada",3.546,-73.705],["Puerto López",4.088,-72.956]],
  "Nariño":[["Pasto",1.214,-77.278],["Tumaco",1.797,-78.766],["Ipiales",0.830,-77.645],["Túquerres",1.086,-77.618]],
  "Norte de Santander":[["Cúcuta",7.894,-72.504],["Ocaña",8.237,-73.356],["Pamplona",7.376,-72.648],["Villa del Rosario",7.834,-72.473]],
  "Putumayo":[["Mocoa",1.150,-76.647],["Puerto Asís",0.513,-76.500],["Orito",0.665,-76.874]],
  "Quindío":[["Armenia",4.535,-75.681],["Calarcá",4.531,-75.643],["Montenegro",4.566,-75.750],["La Tebaida",4.451,-75.786]],
  "Risaralda":[["Pereira",4.814,-75.695],["Dosquebradas",4.838,-75.676],["Santa Rosa de Cabal",4.869,-75.621],["La Virginia",4.897,-75.883]],
  "San Andrés y Providencia":[["San Andrés",12.584,-81.701],["Providencia",13.377,-81.374]],
  "Santander":[["Bucaramanga",7.120,-73.126],["Floridablanca",7.063,-73.087],["Barrancabermeja",7.065,-73.854],["Girón",7.068,-73.169],["San Gil",6.556,-73.133]],
  "Sucre":[["Sincelejo",9.304,-75.397],["Corozal",9.317,-75.291],["Sampués",9.183,-75.380]],
  "Tolima":[["Ibagué",4.439,-75.232],["Espinal",4.150,-74.885],["Melgar",4.204,-74.641],["Honda",5.207,-74.744]],
  "Valle del Cauca":[["Cali",3.452,-76.532],["Palmira",3.540,-76.303],["Buenaventura",3.880,-77.031],["Tuluá",4.085,-76.195],["Cartago",4.746,-75.912],["Buga",3.901,-76.298]],
  "Vaupés":[["Mitú",1.197,-70.173]],
  "Vichada":[["Puerto Carreño",6.189,-67.486]]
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

  // Filtro por departamento -> municipio
  const selDepto = document.getElementById("depto");
  Object.keys(DEPARTAMENTOS).sort().forEach(function (nombre) {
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

// ---------- Filtro departamento -> municipio ----------
function llenarMunicipios() {
  const depto = document.getElementById("depto").value;
  const sel = document.getElementById("municipio");
  sel.innerHTML = '<option value="">— Seleccione un municipio —</option>';
  if (!depto) { sel.disabled = true; return; }
  DEPARTAMENTOS[depto].forEach(function (m) {
    const op = document.createElement("option");
    op.value = m[1] + "," + m[2];
    op.textContent = m[0];
    sel.appendChild(op);
  });
  sel.disabled = false;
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

  MAPA.setView(p, 8);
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

async function cargarMapa() {
  if (mapaCargado) return;
  mapaCargado = true;

  const map = L.map("mapa").setView([4.6, -74.1], 5);
  MAPA = map;
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
    maxZoom: 12
  }).addTo(map);

  // Capa de radar real (nubes/lluvia) de RainViewer, activable con un boton.
  prepararRadar(map);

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

// ---------- Capa de radar real (RainViewer) ----------
let capaRadar = null;
let radarActivo = false;

async function prepararRadar(map) {
  const btn = document.getElementById("btn-radar");
  if (!btn) return;

  btn.addEventListener("click", async function () {
    if (radarActivo) {
      if (capaRadar) { map.removeLayer(capaRadar); capaRadar = null; }
      radarActivo = false;
      btn.classList.remove("activo");
      btn.textContent = "Radar de nubes (satélite)";
      return;
    }
    btn.textContent = "Cargando radar...";
    try {
      const resp = await fetch("https://api.rainviewer.com/public/weather-maps.json");
      const meta = await resp.json();
      const frames = (meta.radar && meta.radar.past) || [];
      if (frames.length === 0) throw new Error("sin datos de radar");
      const ultimo = frames[frames.length - 1]; // cuadro mas reciente
      // Esquema de color 4 (nubes/lluvia), suavizado 1, sin snow.
      const url = meta.host + ultimo.path + "/256/{z}/{x}/{y}/4/1_1.png";
      capaRadar = L.tileLayer(url, {
        opacity: 0.7, attribution: "Radar: RainViewer", maxZoom: 12
      }).addTo(map);
      radarActivo = true;
      btn.classList.add("activo");
      btn.textContent = "Ocultar radar de nubes";
    } catch (e) {
      btn.textContent = "Radar de nubes (satélite)";
      alert("No se pudo cargar el radar en este momento. Intente de nuevo.");
    }
  });
}

// ---------- Botones para prender/apagar mis capas locales ----------
function configurarCapas() {
  const bCalor = document.getElementById("btn-calor");
  const bLluvia = document.getElementById("btn-lluvia-capa");
  if (bCalor) bCalor.addEventListener("click", function () {
    toggleCapa(capaCalor, bCalor, "Calor");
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

window.addEventListener("DOMContentLoaded", function () {
  iniciar();
  configurarCapas();
});
