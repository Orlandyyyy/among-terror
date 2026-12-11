# Among Terror — por Orlandy.dev

Juego de terror online en primera persona (3 a 20 jugadores).

| Carpeta | Qué es |
|---|---|
| `server.mjs` | Servidor: partidas online, página oficial (`/`), juego en el navegador (`/jugar`), `launcher.json` y actualizaciones |
| `public/` | El juego (Three.js) |
| `website/` | Página oficial |
| `launcher/` | Among Launcher (Electron) + instalador (NSIS) |
| `electron/` | El juego para PC (Electron) |
| `tools/` | Generadores de texturas 4K y sonidos (hechos desde cero) |
| `launcher.json` | Versión del juego, link de descarga y noticias que ve el launcher |

## Publicar una versión nueva del juego
1. Subir el zip del juego a GitHub Releases (`AmongTerror-X.Y.Z-win64.zip`).
2. Cambiar en `launcher.json`: `version`, `url`, `size` y `sha256`.
3. Hacer commit: Render se actualiza solo y el launcher muestra **ACTUALIZAR**.

## Render
`render.yaml` crea el servicio `among-terror` (plan Starter, siempre encendido).
