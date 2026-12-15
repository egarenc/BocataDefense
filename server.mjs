/**
 * Servidor de desarrollo ligero (Node.js puro, sin dependencias externas).
 * Sirve los archivos estáticos del juego para probar en navegador de PC o móvil
 * dentro de la misma red Wi-Fi.
 *
 * Uso: npm run dev
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ico': 'image/x-icon'
};

function resolveSafePath(urlPath) {
  const cleanUrl = (urlPath || '/').split('?')[0];
  const relativePath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
  const fullPath = path.resolve(__dirname, relativePath);

  // Evita accesos fuera de la carpeta del proyecto
  if (!fullPath.startsWith(__dirname)) {
    return null;
  }
  return fullPath;
}

const server = http.createServer(async (req, res) => {
  try {
    const filePath = resolveSafePath(req.url);
    if (!filePath) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Acceso denegado');
      return;
    }

    const stat = await fs.stat(filePath);
    const targetPath = stat.isDirectory() ? path.join(filePath, 'index.html') : filePath;
    const ext = path.extname(targetPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const content = await fs.readFile(targetPath);

    // Cabeceras sin caché para que editar archivos JSON o visuales se refleje al instante
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store'
    });
    res.end(content);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Archivo no encontrado');
      return;
    }
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Error interno del servidor');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n🥪 Bocata Defense listo en: http://${HOST}:${PORT}\n`);
});
