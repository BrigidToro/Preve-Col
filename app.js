// Prevé-Col · cerebro de la app
// Los 32 departamentos de Colombia con una alerta de ejemplo cada uno.
// Más adelante estos datos se pueden conectar a fuentes reales (clima, IDEAM).
const DEPARTAMENTOS = {
  "Amazonas":           { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte en la selva. Crecen los ríos, ten cuidado al navegar." },
  "Antioquia":          { nivel: "alto",  tipo: "⛰️ Deslizamiento",   mensaje: "Riesgo de deslizamiento en laderas. Si vives en zona de montaña, mantente alerta." },
  "Arauca":             { nivel: "medio", tipo: "🌊 Ríos crecidos",   mensaje: "Ríos crecidos por lluvia. No cruces caños ni ríos con agua alta." },
  "Atlántico":          { nivel: "medio", tipo: "🌊 Arroyos",         mensaje: "Posibles arroyos por lluvia. No cruces calles con agua." },
  "Bolívar":            { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte. Evita zonas que se inundan." },
  "Boyacá":             { nivel: "bajo",  tipo: "☀️ Tiempo estable",  mensaje: "Sin peligros por ahora. Buen día." },
  "Caldas":             { nivel: "alto",  tipo: "⛰️ Deslizamiento",   mensaje: "Alto riesgo de deslizamiento por lluvias. Evita laderas y vías de montaña." },
  "Caquetá":            { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte. Precaución en vías rurales." },
  "Casanare":           { nivel: "medio", tipo: "🌊 Ríos crecidos",   mensaje: "Ríos crecidos en el llano. Precaución cerca de los ríos." },
  "Cauca":              { nivel: "alto",  tipo: "⛰️ Deslizamiento",   mensaje: "Riesgo de deslizamiento en zona montañosa. Mantente alerta." },
  "Cesar":              { nivel: "bajo",  tipo: "☀️ Tiempo estable",  mensaje: "Sin peligros por ahora. Buen día." },
  "Chocó":              { nivel: "alto",  tipo: "🌊 Inundación",      mensaje: "Lluvia muy fuerte y ríos desbordados. Busca un lugar alto y seguro." },
  "Córdoba":            { nivel: "medio", tipo: "🌊 Ríos crecidos",   mensaje: "El río Sinú puede crecer. Precaución en zonas bajas." },
  "Cundinamarca":       { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte esta tarde. Lleva sombrilla y evita zonas que se inundan." },
  "Guainía":            { nivel: "bajo",  tipo: "☀️ Tiempo estable",  mensaje: "Sin peligros por ahora. Buen día." },
  "Guaviare":           { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte. Precaución en ríos y caminos." },
  "Huila":              { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte. Precaución en vías." },
  "La Guajira":         { nivel: "bajo",  tipo: "☀️ Calor y sol",     mensaje: "Mucho sol y calor. Toma agua y cuídate del sol." },
  "Magdalena":          { nivel: "medio", tipo: "🌊 Marea y lluvia",  mensaje: "Marea alta y lluvia. Precaución cerca del mar." },
  "Meta":               { nivel: "medio", tipo: "🌊 Ríos crecidos",   mensaje: "Ríos crecidos en el llano. No cruces ríos con agua alta." },
  "Nariño":             { nivel: "alto",  tipo: "⛰️ Deslizamiento",   mensaje: "Lluvia y niebla en la montaña. Riesgo de derrumbe en vías." },
  "Norte de Santander": { nivel: "medio", tipo: "🌧️ Lluvia fuerte",  mensaje: "Lluvia fuerte. Precaución al conducir." },
  "Putumayo":           { nivel: "alto",  tipo: "⛰️ Deslizamiento",   mensaje: "Riesgo de deslizamiento en vías de montaña. Mantente alerta." },
  "Quindío":            { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte en el eje cafetero. Conduce con cuidado." },
  "Risaralda":          { nivel: "alto",  tipo: "⛰️ Deslizamiento",   mensaje: "Riesgo de deslizamiento por lluvias. Evita laderas." },
  "San Andrés y Providencia": { nivel: "medio", tipo: "🌀 Viento y mar", mensaje: "Viento fuerte y mar agitado. Precaución en la costa." },
  "Santander":          { nivel: "alto",  tipo: "⛰️ Deslizamiento",   mensaje: "Lluvia en zona de montaña. Riesgo de derrumbe en vías." },
  "Sucre":              { nivel: "medio", tipo: "🌊 Inundación",      mensaje: "Zonas bajas pueden inundarse. Precaución." },
  "Tolima":             { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte. Precaución en ríos y quebradas." },
  "Valle del Cauca":    { nivel: "medio", tipo: "🌧️ Lluvia fuerte",   mensaje: "Lluvia fuerte. Evita zonas que se inundan." },
  "Vaupés":             { nivel: "bajo",  tipo: "☀️ Tiempo estable",  mensaje: "Sin peligros por ahora. Buen día." },
  "Vichada":            { nivel: "bajo",  tipo: "☀️ Tiempo estable",  mensaje: "Sin peligros por ahora. Buen día." }
};

const COLORES = {
  bajo:  { fondo: "#e6f7e6", borde: "#2e9e3f", texto: "#1a5c24", titulo: "Todo tranquilo" },
  medio: { fondo: "#fff6e0", borde: "#e0a500", texto: "#8a6500", titulo: "Ten cuidado" },
  alto:  { fondo: "#fde4e0", borde: "#e4572e", texto: "#8a2c16", titulo: "¡Peligro! Toma precauciones" }
};

function iniciar() {
  const select = document.getElementById("depto");
  Object.keys(DEPARTAMENTOS).sort().forEach(function (nombre) {
    const op = document.createElement("option");
    op.value = nombre;
    op.textContent = nombre;
    select.appendChild(op);
  });
  select.addEventListener("change", mostrarAlerta);
}

function mostrarAlerta() {
  const nombre = document.getElementById("depto").value;
  const caja = document.getElementById("alerta");
  if (!nombre) { caja.style.display = "none"; return; }

  const dato = DEPARTAMENTOS[nombre];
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
