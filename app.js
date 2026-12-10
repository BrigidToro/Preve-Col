// Prevé-Col · cerebro de la app
// 1) Departamento -> ciudad con coordenadas.
// 2) Clima real desde Open-Meteo (gratis, sin clave).
// 3) Reportes de la gente guardados en el navegador (localStorage).

// --- Ciudades principales por departamento, con latitud y longitud ---
const DEPARTAMENTOS = {
  "Amazonas":           [["Leticia", -4.215, -69.941]],
  "Antioquia":          [["Medellín", 6.244, -75.581], ["Bello", 6.337, -75.558], ["Rionegro", 6.155, -75.374]],
  "Arauca":             [["Arauca", 7.084, -70.759], ["Tame", 6.460, -71.740]],
  "Atlántico":          [["Barranquilla", 10.968, -74.781], ["Soledad", 10.917, -74.767]],
  "Bolívar":            [["Cartagena", 10.391, -75.479], ["Magangué", 9.241, -74.754]],
  "Boyacá":             [["Tunja", 5.535, -73.368], ["Duitama", 5.824, -73.033]],
  "Caldas":             [["Manizales", 5.070, -75.520], ["La Dorada", 5.449, -74.665]],
  "Caquetá":            [["Florencia", 1.614, -75.606]],
  "Casanare":           [["Yopal", 5.338, -72.395]],
  "Cauca":              [["Popayán", 2.444, -76.614], ["Santander de Quilichao", 3.011, -76.485]],
  "Cesar":              [["Valledupar", 10.463, -73.253]],
  "Chocó":              [["Quibdó", 5.694, -76.658]],
  "Córdoba":            [["Montería", 8.748, -75.881], ["Lorica", 9.242, -75.814]],
  "Cundinamarca":       [["Bogotá", 4.711, -74.072], ["Soacha", 4.579, -74.217], ["Zipaquirá", 5.027, -74.005]],
  "Guainía":            [["Inírida", 3.865, -67.924]],
  "Guaviare":           [["San José del Guaviare", 2.572, -72.639]],
  "Huila":              [["Neiva", 2.936, -75.280], ["Pitalito", 1.853, -76.051]],
  "La Guajira":         [["Riohacha", 11.544, -72.907], ["Maicao", 11.378, -72.239]],
  "Magdalena":          [["Santa Marta", 11.241, -74.199], ["Ciénaga", 11.007, -74.247]],
  "Meta":               [["Villavicencio", 4.142, -73.629], ["Acacías", 3.990, -73.772]],
  "Nariño":             [["Pasto", 1.214, -77.278], ["Tumaco", 1.797, -78.766], ["Ipiales", 0.830, -77.645]],
  "Norte de Santander": [["Cúcuta", 7.894, -72.504], ["Ocaña", 8.237, -73.356]],
  "Putumayo":           [["Mocoa", 1.150, -76.647], ["Puerto Asís", 0.513, -76.500]],
  "Quindío":            [["Armenia", 4.535, -75.681], ["Calarcá", 4.531, -75.643]],
  "Risaralda":          [["Pereira", 4.814, -75.695], ["Dosquebradas", 4.838, -75.676]],
  "San Andrés y Providencia": [["San Andrés", 12.584, -81.701]],
  "Santander":          [["Bucaramanga", 7.120, -73.126], ["Barrancabermeja", 7.065, -73.854]],
  "Sucre":              [["Sincelejo", 9.304, -75.397]],
  "Tolima":             [["Ibagué", 4.439, -75.232], ["Espinal", 4.150, -74.885]],
  "Valle del Cauca":    [["Cali", 3.452, -76.532], ["Palmira", 3.540, -76.303], ["Buenaventura", 3.880, -77.031]],
  "Vaupés":             [["Mitú", 1.197, -70.173]],
  "Vichada":            [["Puerto Carreño", 6.189, -67.486]]
};

const COLORES = {
  bajo:  { fondo: "#e6f7e6", borde: "#2e9e3f", texto: "#1a5c24", titulo: "Todo tranquilo" },
  medio: { fondo: "#fff6e0", borde: "#e0a500", texto: "#8a6500", titulo: "Ten cuidado" },
  alto:  { fondo: "#fde4e0", borde: "#e4572e", texto: "#8a2c16", titulo: "¡Peligro! Toma precauciones" }
};

// ---------- Inicio ----------
function iniciar() {
  const selDepto = document.getElementById("depto");
  Object.keys(DEPARTAMENTOS).sort().forEach(function (nombre) {
    const op = document.createElement("option");
    op.value = nombre;
    op.textContent = nombre;
    selDepto.appendChild(op);
  });
  selDepto.addEventListener("change", llenarCiudades);
  document.getElementById("ciudad").addEventListener("change", verClima);

  // Reportes
  document.getElementById("form-reporte").addEventListener("submit", guardarReporte);
  pintarReportes();
}

// ---------- Departamento -> ciudades ----------
function llenarCiudades() {
  const depto = document.getElementById("depto").value;
  const selCiudad = document.getElementById("ciudad");
  const caja = document.getElementById("alerta");
  caja.style.display = "none";
  selCiudad.innerHTML = '<option value="">— Elige tu ciudad —</option>';

  if (!depto) { selCiudad.disabled = true; return; }

  DEPARTAMENTOS[depto].forEach(function (c) {
    const op = document.createElement("option");
    op.value = c[1] + "," + c[2]; // lat,lon
    op.textContent = c[0];
    selCiudad.appendChild(op);
  });
  selCiudad.disabled = false;
}

// ---------- Clima real ----------
async function verClima() {
  const valor = document.getElementById("ciudad").value;
  const nombre = document.getElementById("ciudad").selectedOptions[0].textContent;
  const caja = document.getElementById("alerta");
  if (!valor) { caja.style.display = "none"; return; }

  const partes = valor.split(",");
  const lat = partes[0], lon = partes[1];

  caja.style.display = "block";
  caja.style.background = "#eef3ff";
  caja.style.borderLeft = "8px solid #0a6cf5";
  caja.style.color = "#063b85";
  caja.innerHTML = "<p>⏳ Buscando el clima de " + nombre + "...</p>";

  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat +
    "&longitude=" + lon +
    "&current=temperature_2m,precipitation,weather_code,wind_speed_10m" +
    "&daily=precipitation_sum&forecast_days=1&timezone=America%2FBogota";

  try {
    const resp = await fetch(url);
    const data = await resp.json();
    pintarClima(nombre, data);
  } catch (e) {
    caja.style.background = "#fde4e0";
    caja.style.borderLeft = "8px solid #e4572e";
    caja.style.color = "#8a2c16";
    caja.innerHTML = "<p>No pude conectar con el clima. Revisa tu internet e intenta de nuevo.</p>";
  }
}

function pintarClima(nombre, data) {
  const cur = data.current || {};
  const temp = Math.round(cur.temperature_2m);
  const lluviaAhora = cur.precipitation || 0;
  const lluviaDia = (data.daily && data.daily.precipitation_sum) ? data.daily.precipitation_sum[0] : 0;
  const viento = Math.round(cur.wind_speed_10m || 0);

  // Decidir nivel de peligro por la lluvia del día
  let nivel = "bajo", tipo = "☀️ Tiempo estable", consejo = "Sin peligros por ahora. Buen día.";
  if (lluviaDia >= 20) {
    nivel = "alto"; tipo = "🌧️ Lluvia muy fuerte";
    consejo = "Lluvia muy fuerte hoy. Riesgo de inundación o deslizamiento. Evita ríos y laderas.";
  } else if (lluviaDia >= 5) {
    nivel = "medio"; tipo = "🌧️ Lluvia";
    consejo = "Va a llover. Lleva sombrilla y precaución en las vías.";
  }
  if (viento >= 40) {
    nivel = (nivel === "bajo") ? "medio" : nivel;
    tipo = "🌀 Viento fuerte";
    consejo = "Viento fuerte. Cuidado con objetos que puedan caer.";
  }

  const color = COLORES[nivel];
  const caja = document.getElementById("alerta");
  caja.style.background = color.fondo;
  caja.style.borderLeft = "8px solid " + color.borde;
  caja.style.color = color.texto;
  caja.innerHTML =
    '<h3>' + color.titulo + '</h3>' +
    '<p class="alerta-tipo">' + tipo + ' · ' + nombre + '</p>' +
    '<p>🌡️ Ahora: <b>' + temp + '°C</b> · 💨 Viento: ' + viento + ' km/h</p>' +
    '<p>🌧️ Lluvia esperada hoy: <b>' + lluviaDia.toFixed(1) + ' mm</b></p>' +
    '<p>' + consejo + '</p>' +
    '<p class="alerta-emergencia">📞 Emergencias: <a href="tel:123">123</a></p>' +
    '<p class="alerta-fuente">Datos reales del clima · Open-Meteo</p>';
}

// ---------- Reportes de la gente ----------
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
    lugar: lugar,
    texto: texto,
    fecha: ahora.toLocaleDateString("es-CO") + " " + ahora.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })
  });
  localStorage.setItem("preve_reportes", JSON.stringify(lista.slice(0, 30)));
  ev.target.reset();
  pintarReportes();
}

function pintarReportes() {
  const cont = document.getElementById("lista-reportes");
  const lista = leerReportes();
  if (lista.length === 0) {
    cont.innerHTML = '<p class="vacio">Aún no hay reportes. ¡Sé la primera persona en avisar!</p>';
    return;
  }
  cont.innerHTML = lista.map(function (r) {
    return '<div class="reporte">' +
      '<p class="r-lugar">📍 ' + escapar(r.lugar) + '</p>' +
      '<p class="r-texto">' + escapar(r.texto) + '</p>' +
      '<p class="r-fecha">' + escapar(r.fecha) + '</p>' +
      '</div>';
  }).join("");
}

// Evita que un reporte con código dañe la página
function escapar(txt) {
  const d = document.createElement("div");
  d.textContent = txt;
  return d.innerHTML;
}

window.addEventListener("DOMContentLoaded", iniciar);
