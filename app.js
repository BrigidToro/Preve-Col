// Prevé-Col · cerebro de la app
// Datos de ejemplo por ciudad. Más adelante se pueden conectar a datos reales.
const CIUDADES = {
  "Bogotá":       { nivel: "medio", tipo: "🌧️ Lluvia fuerte", mensaje: "Lluvia fuerte esta tarde. Lleva sombrilla y evita zonas que se inundan." },
  "Medellín":     { nivel: "alto",  tipo: "⛰️ Deslizamiento", mensaje: "Riesgo de deslizamiento en las laderas. Si vives en zona de ladera, mantente alerta." },
  "Cali":         { nivel: "bajo",  tipo: "☀️ Tiempo estable", mensaje: "Sin peligros por ahora. Buen día." },
  "Barranquilla": { nivel: "medio", tipo: "🌊 Río y arroyos", mensaje: "Posibles arroyos por lluvia. No cruces calles con agua." },
  "Cartagena":    { nivel: "medio", tipo: "🌊 Marea alta",     mensaje: "Marea alta y lluvia. Precaución cerca del mar." },
  "Cúcuta":       { nivel: "bajo",  tipo: "☀️ Tiempo estable", mensaje: "Sin peligros por ahora. Buen día." },
  "Bucaramanga":  { nivel: "alto",  tipo: "⛰️ Deslizamiento", mensaje: "Lluvia en zona de montaña. Riesgo de derrumbe en vías." },
  "Pereira":      { nivel: "medio", tipo: "🌧️ Lluvia fuerte", mensaje: "Lluvia fuerte en el eje cafetero. Conduce con cuidado." },
  "Manizales":    { nivel: "alto",  tipo: "⛰️ Deslizamiento", mensaje: "Alto riesgo de deslizamiento por lluvias. Evita laderas." },
  "Pasto":        { nivel: "medio", tipo: "🌫️ Niebla y lluvia", mensaje: "Niebla y lluvia. Precaución al conducir." }
};

const COLORES = {
  bajo:  { fondo: "#e6f7e6", borde: "#2e9e3f", texto: "#1a5c24", titulo: "Todo tranquilo" },
  medio: { fondo: "#fff6e0", borde: "#e0a500", texto: "#8a6500", titulo: "Ten cuidado" },
  alto:  { fondo: "#fde4e0", borde: "#e4572e", texto: "#8a2c16", titulo: "¡Peligro! Toma precauciones" }
};

function iniciar() {
  const select = document.getElementById("ciudad");
  // Llenar la lista de ciudades
  Object.keys(CIUDADES).sort().forEach(function (nombre) {
    const op = document.createElement("option");
    op.value = nombre;
    op.textContent = nombre;
    select.appendChild(op);
  });
  select.addEventListener("change", mostrarAlerta);
}

function mostrarAlerta() {
  const nombre = document.getElementById("ciudad").value;
  const caja = document.getElementById("alerta");
  if (!nombre) { caja.style.display = "none"; return; }

  const dato = CIUDADES[nombre];
  const color = COLORES[dato.nivel];

  caja.style.display = "block";
  caja.style.background = color.fondo;
  caja.style.borderLeft = "8px solid " + color.borde;
  caja.style.color = color.texto;
  caja.innerHTML =
    '<h3>' + color.titulo + '</h3>' +
    '<p class="alerta-tipo">' + dato.tipo + ' · ' + nombre + '</p>' +
    '<p>' + dato.mensaje + '</p>' +
    '<p class="alerta-emergencia">📞 Emergencias: <a href="tel:123">123</a></p>';
}

window.addEventListener("DOMContentLoaded", iniciar);
