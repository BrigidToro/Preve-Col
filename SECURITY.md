# Política de seguridad — Prevé-Col

## Modelo de amenazas

Prevé-Col es una aplicación **100% del lado del cliente** (HTML, CSS y JavaScript),
servida como sitio estático en GitHub Pages. No hay servidor propio, base de datos
ni backend que gestione credenciales. Esto reduce de forma importante la superficie
de ataque.

### Qué datos se manejan

| Dato | Dónde vive | Riesgo |
|---|---|---|
| Ubicación del usuario (GPS) | Solo en memoria del navegador, para una consulta puntual | No se almacena ni se transmite a terceros |
| Reportes ciudadanos | `localStorage` del propio dispositivo | No salen del navegador del usuario |
| Consultas de clima | Peticiones HTTPS a Open-Meteo | Sin datos personales |

## Medidas implementadas

- **HTTPS obligatorio.** El sitio se sirve por HTTPS (GitHub Pages) y todas las
  APIs externas se consumen por HTTPS.
- **Subresource Integrity (SRI).** Las librerías cargadas por CDN (Leaflet) usan
  atributos `integrity` + `crossorigin`. Si el archivo del CDN fuera alterado, el
  navegador lo rechaza.
- **Saneamiento de entradas.** Todo texto que proviene del usuario o de una API se
  pasa por una función de escape (`escapar()`) antes de insertarse en el DOM, para
  evitar inyección de HTML/JS (XSS).
- **Sin claves ni secretos en el código.** Las APIs usadas (Open-Meteo) son públicas
  y no requieren API key, por lo que no hay credenciales en el repositorio.
- **Sin dependencias instaladas.** No hay `package.json` ni `node_modules`; la única
  dependencia de terceros es Leaflet, fijada a una versión concreta.
- **Alertas de Dependabot activadas** en el repositorio.

## Buenas prácticas para contribuir

- No agregar claves de API ni tokens al repositorio. Usar variables de entorno o
  servicios sin credenciales.
- Mantener el escape de toda entrada de usuario antes de renderizarla.
- Fijar versiones de cualquier dependencia de CDN y añadir su hash SRI.
- Revisar que las nuevas APIs se consuman únicamente por HTTPS.

## Reportar una vulnerabilidad

Si encuentra un problema de seguridad, por favor **no** abra un issue público.
Contacte de forma privada a la autora a través de
[LinkedIn](https://www.linkedin.com/in/brigid-vanesa-toro-males-8b37092a6).

## Limitaciones conocidas

- Los reportes ciudadanos son locales al dispositivo; no hay autenticación porque no
  hay backend. Cuando se integre un backend (p. ej. Firebase), deberán añadirse
  reglas de seguridad de la base de datos y validación del lado del servidor.
- Los datos de clima provienen de un tercero (Open-Meteo); la app no garantiza su
  disponibilidad ni reemplaza las alertas oficiales del IDEAM/UNGRD.
