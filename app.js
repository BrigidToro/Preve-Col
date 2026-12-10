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
  const input = document.getElementById("busqueda");
  input.addEventListener("input", debounce(buscarMunicipios, 350));

  document.getElementById("btn-ubicacion").addEventListener("click", usarMiUbicacion);
  document.getElementById("form-reporte").addEventListener("submit", guardarReporte);
  pintarReportes();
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
    pos => consultarClima("Su ubicacion actual", pos.coords.latitude.toFixed(4), pos.coords.longitude.toFixed(4)),
    ()  => caja.mostrar("medio", "Permiso denegado", "No se concedio acceso a la ubicacion. Use el buscador.")
  );
}

// ---------- Forecast: clima real por coordenadas ----------
async function consultarClima(nombre, lat, lon) {
  const caja = cajaAlerta();
  caja.cargando("Consultando clima de " + nombre + "...");

  const url = FORECAST_URL + "?latitude=" + lat + "&longitude=" + lon +
    "&current=temperature_2m,precipitation,wind_speed_10m" +
    "&daily=precipitation_sum&forecast_days=1&timezone=America%2FBogota";

  try {
    const resp = await fetch(url);
    const data = await resp.json();
    clasificarYpintar(nombre, data);
  } catch (e) {
    caja.mostrar("alto", "Error de conexion", "No se pudo obtener el clima. Intente de nuevo.");
  }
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
