# Publicar Guerra de Reinos (online con código de sala)

Lo que ya está listo en esta carpeta: `server.js` (archivos + salas por WebSocket, con compresión gzip y `/health`), `package.json`, `render.yaml` y `.gitignore`.

## Pasos (Render, gratis)
1. Crea un repositorio en GitHub y sube esta carpeta (`node_modules` ya está ignorado). En la carpeta:
   `git remote add origin https://github.com/TU_USUARIO/guerra-de-reinos.git` y `git push -u origin main`.
2. En https://render.com crea una cuenta, **New + → Blueprint**, elige el repositorio. Usa `render.yaml` (comando `node server.js`, comprobación `/health`).
   (Railway y Fly.io también sirven: arranque `node server.js`; el puerto lo da la variable `PORT`.)
3. Render te da una URL `https://guerra-de-reinos-xxxx.onrender.com`. Compártela.
4. Un jugador pulsa «Partida online → Crear partida» y comparte el código de 6 letras (o el enlace `URL/CODIGO`); los demás lo escriben en «Unirse con un código».

## Notas
- El plan gratis duerme el servidor tras ~15 min sin uso: la primera visita tarda ~30 s. Mientras hay una partida en curso no se duerme.
- La simulación corre en el navegador del anfitrión; el servidor solo reparte mensajes. Si el anfitrión se va, otro jugador continúa la partida (tarda unos 20 s).
- Si un jugador pierde la conexión, tiene 15 s de gracia en la sala; el navegador reintenta solo.
- Voces y efectos reales: pon los `.mp3` en `assets/audio/` y lista sus rutas en `assets/audio/manifest.json`.
- Prueba local antes de subir: `npm install`, `npm start` y abre http://localhost:8080 en dos pestañas.
