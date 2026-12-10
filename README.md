<h1 align="center">🛡️ Prevé-Col</h1>

<p align="center">
  <b>Sistema web de alertas tempranas por riesgo climático para Colombia.</b><br>
  Avisar antes de que pase. Para toda Colombia. 🇨🇴
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5"/>
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3"/>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript"/>
  <img src="https://img.shields.io/badge/Open--Meteo-API-00A1E4?style=for-the-badge" alt="Open-Meteo"/>
  <img src="https://img.shields.io/badge/GitHub%20Pages-deployed-222?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Pages"/>
</p>

<p align="center">
  🌐 <b>Demo en vivo:</b> <a href="https://brigidtoro.github.io/Preve-Col/">brigidtoro.github.io/Preve-Col</a>
</p>

---

## 📑 Tabla de contenido

- [Descripción](#-descripción)
- [Problema que resuelve](#-problema-que-resuelve)
- [Características](#-características)
- [Arquitectura](#-arquitectura)
- [Stack técnico](#-stack-técnico)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [API de clima (Open-Meteo)](#-api-de-clima-open-meteo)
- [Lógica de niveles de alerta](#-lógica-de-niveles-de-alerta)
- [Cómo ejecutarlo localmente](#-cómo-ejecutarlo-localmente)
- [Despliegue](#-despliegue)
- [Cobertura geográfica](#-cobertura-geográfica)
- [Limitaciones conocidas](#-limitaciones-conocidas)
- [Hoja de ruta](#-hoja-de-ruta)
- [Autora](#-autora)

---

## 📝 Descripción

**Prevé-Col** es una aplicación web (SPA estática) de alertas tempranas por riesgo climático, pensada para cualquier persona en Colombia. Consulta datos meteorológicos reales en tiempo real y los traduce en un nivel de riesgo con recomendaciones claras de acción.

No requiere instalación ni cuenta de usuario: corre 100% en el navegador y se sirve como sitio estático desde GitHub Pages.

## 🎯 Problema que resuelve

En muchas regiones del país las alertas por lluvias, deslizamientos o crecientes llegan tarde o no llegan. Prevé-Col acerca información climática oficial a cualquier persona con un celular, en lenguaje sencillo y con un color que se entiende de un vistazo (verde / amarillo / rojo).

## ✨ Características

| Característica | Descripción | Estado |
|---|---|---|
| 🌡️ Clima en tiempo real | Temperatura, viento y precipitación desde la API de Open-Meteo | ✅ |
| 🗺️ Selector jerárquico | Departamento → ciudad (32 departamentos, hasta 6 ciudades c/u) | ✅ |
| 📍 Geolocalización | Botón que usa el GPS del navegador (`navigator.geolocation`) | ✅ |
| 🚦 Niveles de riesgo | Cálculo automático bajo / medio / alto con código de color | ✅ |
| 📞 Línea de emergencia | Enlace directo `tel:123` | ✅ |
| 📢 Reportes ciudadanos | Formulario con persistencia local (`localStorage`) | ✅ (local) |
| ♿ Accesibilidad | Contraste de color, `:focus` visible, HTML semántico | ✅ |
| ☁️ Reportes compartidos | Backend en la nube (Firebase/Firestore) | 🔜 pendiente |

## 🏗️ Arquitectura

Aplicación cliente, sin servidor propio. El navegador consume directamente la API pública de clima.

```
┌─────────────────────────────────────────────┐
│                 Navegador                     │
│                                               │
│   index.html ──► style.css                    │
│        │                                      │
│        └──► app.js                            │
│              ├─ Selector depto/ciudad         │
│              ├─ fetch() ──────────────┐       │
│              ├─ Geolocation API       │       │
│              └─ localStorage          │       │
└───────────────────────────────────────┼───────┘
                                         │ HTTPS
                                         ▼
                            ┌────────────────────────┐
                            │   Open-Meteo API        │
                            │   (clima en tiempo real)│
                            └────────────────────────┘

Hosting estático: GitHub Pages
```

## 🧰 Stack técnico

- **HTML5** semántico (`<header>`, `<section>`, `<footer>`, `<form>`).
- **CSS3** con variables (`:root`), Flexbox y CSS Grid responsivo.
- **JavaScript (ES6+)** puro, sin frameworks ni dependencias.
  - `async/await` y `fetch` para la API.
  - `navigator.geolocation` para ubicación.
  - `localStorage` para persistencia de reportes.
- **Open-Meteo** como fuente de datos (gratuita, sin API key).
- **GitHub Pages** como hosting (CI/CD implícito en cada `push`).

## 📂 Estructura del proyecto

```
Preve-Col/
├── index.html      # Estructura y contenido de la página
├── style.css       # Estilos, variables de tema y diseño responsivo
├── app.js          # Lógica: datos, API, geolocalización y reportes
└── README.md       # Esta documentación
```

## 🌦️ API de clima (Open-Meteo)

Se consume el endpoint de pronóstico. Ejemplo (Bogotá):

```http
GET https://api.open-meteo.com/v1/forecast
    ?latitude=4.711
    &longitude=-74.072
    &current=temperature_2m,precipitation,weather_code,wind_speed_10m
    &daily=precipitation_sum
    &forecast_days=1
    &timezone=America/Bogota
```

Respuesta relevante (resumida):

```json
{
  "current": {
    "temperature_2m": 13.0,
    "wind_speed_10m": 2.0,
    "precipitation": 0.0
  },
  "daily": {
    "precipitation_sum": [1.6]
  }
}
```

## 🚦 Lógica de niveles de alerta

El nivel se deriva de la precipitación diaria esperada y la velocidad del viento:

| Condición (lluvia diaria) | Nivel | Color | Mensaje |
|---|---|---|---|
| `precipitation_sum >= 20 mm` | **Alto** | 🔴 Rojo | Riesgo de inundación/deslizamiento |
| `5 mm <= precipitation_sum < 20 mm` | **Medio** | 🟡 Amarillo | Va a llover, precaución |
| `precipitation_sum < 5 mm` | **Bajo** | 🟢 Verde | Tiempo estable |
| `wind_speed_10m >= 40 km/h` | eleva a **Medio+** | 🟡 | Viento fuerte |

```javascript
let nivel = "bajo";
if (lluviaDia >= 20)      nivel = "alto";
else if (lluviaDia >= 5)  nivel = "medio";
if (viento >= 40)         nivel = (nivel === "bajo") ? "medio" : nivel;
```

> Los umbrales son una primera aproximación y pueden ajustarse con criterios del IDEAM.

## 💻 Cómo ejecutarlo localmente

No hay build ni dependencias. Basta con servir la carpeta:

```bash
# Clonar
git clone https://github.com/BrigidToro/Preve-Col.git
cd Preve-Col

# Opción 1: abrir index.html en el navegador
# Opción 2: servidor local (recomendado para la geolocalización)
python -m http.server 8000
# luego abrir http://localhost:8000
```

> La geolocalización del navegador requiere `https://` o `localhost`. Por eso en producción se sirve por HTTPS desde GitHub Pages.

## 🚀 Despliegue

El sitio se publica automáticamente con **GitHub Pages** desde la rama `main`, carpeta raíz (`/`). Cada `git push` a `main` actualiza la web en 1–2 minutos.

```
Rama: main  ·  Carpeta: /(root)  ·  URL: https://brigidtoro.github.io/Preve-Col/
```

## 🗺️ Cobertura geográfica

- **32 departamentos** de Colombia.
- **Hasta 6 ciudades** por departamento, con coordenadas (lat/lon) reales.
- Geolocalización para cualquier punto dentro (o fuera) del listado.

## ⚠️ Limitaciones conocidas

- Los **reportes ciudadanos** se guardan en `localStorage`: son locales a cada dispositivo y no se comparten entre usuarios (pendiente backend en la nube).
- Los umbrales de riesgo son heurísticos, no provienen aún de alertas oficiales del IDEAM/UNGRD.
- La cobertura de ciudades es de las principales por departamento, no de todos los municipios.

## 🛣️ Hoja de ruta

- [ ] Backend de reportes compartidos (Firebase / Firestore).
- [ ] Integrar alertas oficiales (IDEAM / UNGRD).
- [ ] Notificaciones push (PWA + Service Worker).
- [ ] Modo sin conexión (cachear última consulta).
- [ ] Más municipios por departamento.
- [ ] Historial de clima por ciudad.

## 🔒 Seguridad

El proyecto es 100% del lado del cliente, sin backend ni credenciales. Medidas aplicadas:

- **HTTPS** en el sitio y en todas las APIs externas.
- **Subresource Integrity (SRI)** en las librerías de CDN (Leaflet) con `integrity` + `crossorigin`.
- **Saneamiento de entradas** (`escapar()`) contra XSS en todo texto de usuario o API.
- **Sin claves ni secretos** en el repositorio (Open-Meteo no requiere API key).
- **Sin dependencias instaladas** (sin `package.json` / `node_modules`).
- **Alertas de Dependabot** activadas.

Política completa y cómo reportar una vulnerabilidad: ver [`SECURITY.md`](SECURITY.md).

## 👩‍💻 Autora

**Brigid Toro** — Desarrolladora, Colombia 🇨🇴

[![GitHub](https://img.shields.io/badge/GitHub-BrigidToro-181717?style=flat&logo=github)](https://github.com/BrigidToro)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Brigid%20Toro-0A66C2?style=flat&logo=linkedin)](https://www.linkedin.com/in/brigid-vanesa-toro-males-8b37092a6)

<p align="center"><i>Un proyecto pequeño puede proteger a toda una nación.</i></p>
