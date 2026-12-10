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
- [Lógica de niveles de alerta](#-lógica-de-niveles-de-alerta)
- [Cómo ejecutarlo localmente](#-cómo-ejecutarlo-localmente)
- [Despliegue](#-despliegue)
- [Cobertura geográfica](#-cobertura-geográfica)
- [Autora](#-autora)

---

## 📝 Descripción

**Prevé-Col** es una aplicación web (SPA estática) de alertas tempranas por riesgo climático, pensada para cualquier persona en Colombia. Consulta datos meteorológicos reales en tiempo real y los traduce en un nivel de riesgo con recomendaciones claras de acción.

No requiere instalación ni cuenta de usuario: corre 100% en el navegador y se sirve como sitio estático desde GitHub Pages.

## 🎯 Problema que resuelve

En muchas regiones del país las alertas por lluvias, deslizamientos o crecientes llegan tarde o no llegan. Prevé-Col acerca información climática a cualquier persona con un celular, en lenguaje sencillo y con un color que se entiende de un vistazo (verde / amarillo / rojo).

## ✨ Características

| Característica | Descripción |
|---|---|
| 🌡️ Clima en tiempo real | Temperatura, viento, nubosidad y precipitación |
| 🗺️ Filtro por departamento y municipio | Todos los municipios del país |
| 🔎 Buscador por nombre | Encuentra cualquier municipio |
| 📍 Geolocalización | Usa el GPS del navegador |
| 📅 Pronóstico a 7 días | Evolución del clima con probabilidad de lluvia |
| 🗺️ Mapa nacional con radar | Nubes reales sobre todo Colombia, capas de calor y lluvia |
| 🚦 Niveles de riesgo | Bajo / medio / alto con código de color |
| 📞 Líneas de emergencia | Números oficiales de Colombia |
| 🌙 Modo claro / oscuro | Con preferencia guardada |
| 📢 Reportes ciudadanos | Registro de condiciones de riesgo observadas |

## 🏗️ Arquitectura

Aplicación cliente, sin servidor propio. El navegador consume directamente APIs públicas de clima y datos abiertos.

```
Navegador
  ├── index.html · style.css · app.js
  ├── Clima           → Open-Meteo API
  ├── Radar de nubes  → RainViewer
  ├── Municipios      → datos.gov.co (DIVIPOLA)
  └── Mapa            → Leaflet + OpenStreetMap

Hosting estático: GitHub Pages
```

## 🧰 Stack técnico

- **HTML5** semántico.
- **CSS3** con variables de tema (claro/oscuro), Flexbox y CSS Grid responsivo.
- **JavaScript (ES6+)** puro, sin frameworks.
- **Leaflet** para el mapa interactivo.
- **GitHub Pages** como hosting.

## 🚦 Lógica de niveles de alerta

El nivel se deriva de la precipitación diaria esperada y la velocidad del viento:

| Lluvia diaria | Nivel | Color |
|---|---|---|
| ≥ 20 mm | Alto | 🔴 Rojo |
| 5 – 20 mm | Medio | 🟡 Amarillo |
| < 5 mm | Bajo | 🟢 Verde |
| Viento ≥ 40 km/h | eleva el nivel | — |

## 💻 Cómo ejecutarlo localmente

No hay build ni dependencias. Basta con servir la carpeta:

```bash
git clone https://github.com/BrigidToro/Preve-Col.git
cd Preve-Col
python -m http.server 8000
# abrir http://localhost:8000
```

> La geolocalización del navegador requiere `https://` o `localhost`.

## 🚀 Despliegue

El sitio se publica con **GitHub Pages** desde la rama `main`, carpeta raíz. Cada `git push` a `main` actualiza la web en 1–2 minutos.

## 🗺️ Cobertura geográfica

- **32 departamentos** de Colombia.
- **Todos los municipios** del país, cargados desde datos abiertos del gobierno (DIVIPOLA).
- Geolocalización para cualquier punto.

## 👩‍💻 Autora

**Brigid Toro** — Desarrolladora, Colombia 🇨🇴

[![GitHub](https://img.shields.io/badge/GitHub-BrigidToro-181717?style=flat&logo=github)](https://github.com/BrigidToro)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Brigid%20Toro-0A66C2?style=flat&logo=linkedin)](https://www.linkedin.com/in/brigid-vanesa-toro-males-8b37092a6)

<p align="center"><i>Un proyecto pequeño puede proteger a toda una nación.</i></p>
