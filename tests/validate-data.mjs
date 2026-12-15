/**
 * Script rápido de QA para validar los archivos JSON editables tras cualquier cambio.
 * Uso: npm run validate:data
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGameData, validateGameData } from '../src/core/data-loader.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

async function readLocalJson(relativePath) {
  const raw = await fs.readFile(path.join(ROOT, relativePath), 'utf8');
  return JSON.parse(raw);
}

try {
  const bundle = await loadGameData(readLocalJson);
  const report = validateGameData(bundle);
  console.log('Validación de datos completada:', report.stats);
  if (report.warnings.length > 0) {
    console.warn('Avisos:\n- ' + report.warnings.join('\n- '));
  } else {
    console.log('Sin errores ni avisos.');
  }
} catch (err) {
  console.error('Error en los datos del juego:', err.message);
  process.exit(1);
}
