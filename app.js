// Prevé-Col · cerebro de la app
// 1) Departamento -> ciudad con coordenadas.
// 2) Clima real desde Open-Meteo (gratis, sin clave).
// 3) Reportes de la gente guardados en el navegador (localStorage).

// --- Ciudades principales por departamento, con latitud y longitud ---
const DEPARTAMENTOS = {
  "Amazonas":           [["Leticia", -4.215, -69.941], ["Puerto Nariño", -3.772, -70.358]],
  "Antioquia":          [["Medellín", 6.244, -75.581], ["Bello", 6.337, -75.558], ["Itagüí", 6.184, -75.599], ["Rionegro", 6.155, -75.374], ["Apartadó", 7.883, -76.625], ["Turbo", 8.094, -76.728]],
  "Arauca":             [["Arauca", 7.084, -70.759], ["Tame", 6.460, -71.740], ["Saravena", 6.955, -71.873]],
  "Atlántico":          [["Barranquilla", 10.968, -74.781], ["Soledad", 10.917, -74.767], ["Malambo", 10.859, -74.774], ["Sabanalarga", 10.630, -74.922]],
  "Bolívar":            [["Cartagena", 10.391, -75.479], ["Magangué", 9.241, -74.754], ["Turbaco", 10.330, -75.414], ["El Carmen de Bolívar", 9.717, -75.121]],
  "Boyacá":             [["Tunja", 5.535, -73.368], ["Duitama", 5.824, -73.033], ["Sogamoso", 5.714, -72.930], ["Chiquinquirá", 5.617, -73.818]],
  "Caldas":             [["Manizales", 5.070, -75.520], ["La Dorada", 5.449, -74.665], ["Chinchiná", 4.983, -75.606], ["Villamaría", 5.043, -75.515]],
  "Caquetá":            [["Florencia", 1.614, -75.606], ["San Vicente del Caguán", 2.113, -74.768]],
  "Casanare":           [["Yopal", 5.338, -72.395], ["Aguazul", 5.173, -72.548], ["Villanueva", 4.610, -72.928]],
  "Cauca":              [["Popayán", 2.444, -76.614], ["Santander de Quilichao", 3.011, -76.485], ["Puerto Tejada", 3.233, -76.419]],
  "Cesar":              [["Valledupar", 10.463, -73.253], ["Aguachica", 8.309, -73.616], ["Bosconia", 9.975, -73.891]],
  "Chocó":              [["Quibdó", 5.694, -76.658], ["Istmina", 5.159, -76.684], ["Bahía Solano", 6.223, -77.401]],
  "Córdoba":            [["Montería", 8.748, -75.881], ["Lorica", 9.242, -75.814], ["Cereté", 8.885, -75.792], ["Sahagún", 8.947, -75.445]],
  "Cundinamarca":       [["Bogotá", 4.711, -74.072], ["Soacha", 4.579, -74.217], ["Zipaquirá", 5.027, -74.005], ["Facatativá", 4.816, -74.355], ["Fusagasugá", 4.336, -74.364], ["Girardot", 4.304, -74.803]],
  "Guainía":            [["Inírida", 3.865, -67.924]],
  "Guaviare":           [["San José del Guaviare", 2.572, -72.639]],
  "Huila":              [["Neiva", 2.936, -75.280], ["Pitalito", 1.853, -76.051], ["Garzón", 2.197, -75.627], ["La Plata", 2.393, -75.891]],
  "La Guajira":         [["Riohacha", 11.544, -72.907], ["Maicao", 11.378, -72.239], ["Uribia", 11.714, -72.266], ["Fonseca", 10.886, -72.849]],
  "Magdalena":          [["Santa Marta", 11.241, -74.199], ["Ciénaga", 11.007, -74.247], ["Fundación", 10.520, -74.189], ["El Banco", 9.004, -73.975]],
  "Meta":               [["Villavicencio", 4.142, -73.629], ["Acacías", 3.990, -73.772], ["Granada", 3.546, -73.705], ["Puerto López", 4.088, -72.956]],
  "Nariño":             [["Pasto", 1.214, -77.278], ["Tumaco", 1.797, -78.766], ["Ipiales", 0.830, -77.645], ["Túquerres", 1.086, -77.618]],
  "Norte de Santander": [["Cúcuta", 7.894, -72.504], ["Ocaña", 8.237, -73.356], ["Pamplona", 7.376, -72.648], ["Villa del Rosario", 7.834, -72.473]],
  "Putumayo":           [["Mocoa", 1.150, -76.647], ["Puerto Asís", 0.513, -76.500], ["Orito", 0.665, -76.874]],
  "Quindío":            [["Armenia", 4.535, -75.681], ["Calarcá", 4.531, -75.643], ["Montenegro", 4.566, -75.750], ["La Tebaida", 4.451, -75.786]],
  "Risaralda":          [["Pereira", 4.814, -75.695], ["Dosquebradas", 4.838, -75.676], ["Santa Rosa de Cabal", 4.869, -75.621], ["La Virginia", 4.897, -75.883]],
  "San Andrés y Providencia": [["San Andrés", 12.584, -81.701], ["Providencia", 13.377, -81.374]],
  "Santander":          [["Bucaramanga", 7.120, -73.126], ["Floridablanca", 7.063, -73.087], ["Barrancabermeja", 7.065, -73.854], ["Girón", 7.068, -73.169], ["San Gil", 6.556, -73.133]],
  "Sucre":              [["Sincelejo", 9.304, -75.397], ["Corozal", 9.317, -75.291], ["Sampués", 9.183, -75.380]],
  "Tolima":             [["Ibagué", 4.439, -75.232], ["Espinal", 4.150, -74.885], ["Melgar", 4.204, -74.641], ["Honda", 5.207, -74.744]],
  "Valle del Cauca":    [["Cali", 3.452, -76.532], ["Palmira", 3.540, -76.303], ["Buenaventura", 3.880, -77.031], ["Tuluá", 4.085, -76.195], ["Cartago", 4.746, -75.912], ["Buga", 3.901, -76.298]],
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

  // Botón de ubicación
  document.getElementById("btn-ubicacion").addEventListener("click", usarMiUbicacion);

  // Reportes
  document.getElementById("form-reporte").addEventListener("submit", guardarReporte);
  pintarReportes();
}

// ---------- Mi ubicación (GPS del navegador) ----------
function usarMiUbicacion() {
  const caja = document.getElementById("alerta");
  if (!navigator.geolocation) {
    alert("Tu navegador no permite ubicación. Elige tu ciudad en la lista.");
    return;
  }
  caja.style.display = "block";
  caja.style.background = "#eef3ff";
  caja.style.borderLeft = "8px solid #0a6cf5";
  caja.style.color = "#063b85";
  caja.innerHTML = "<p>📍 Buscando dónde estás...</p>";

  navigator.geolocation.getCurrentPosition(
    function (pos) {
      const lat = pos.coords.latitude.toFixed(3);
      const lon = pos.coords.longitude.toFixed(3);
      // Pide el clima directo con tus coordenadas
      document.getElementById("depto").value = "";
      document.getElementById("ciudad").innerHTML = '<option value="">— Elige tu ciudad —</option>';
      document.getElementById("ciudad").disabled = true;
      verClimaPorCoords("Tu ubicación", lat, lon);
    },
    function () {
      caja.style.background = "#fff6e0";
      caja.style.borderLeft = "8px solid #e0a500";
      caja.style.color = "#8a6500";
      caja.innerHTML = "<p>No me diste permiso de ubicación. Elige tu ciudad en la lista. 👆</p>";
    }
  );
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
  verClimaPorCoords(nombre, partes[0], partes[1]);
}

async function verClimaPorCoords(nombre, lat, lon) {
  const caja = document.getElementById("alerta");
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
