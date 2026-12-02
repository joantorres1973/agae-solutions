// Pruebas automáticas de la API PHP (public/api) con PHP 8.2 real en WebAssembly.
// Uso: npm run test:api            (todas)
//      npm run test:api -- votacion (solo las que contengan ese nombre)
// No usan red, ni SMTP, ni datos reales: cada prueba crea su propio sistema de archivos en memoria.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../..');

// Las pruebas de precios y de llave de empresa comparan el PHP con el código real de TypeScript.
// Node ejecuta TypeScript directamente solo en archivos .mts con importaciones explícitas.
const tmp = path.join(dir, '.tmp-precio');
fs.mkdirSync(tmp, { recursive: true });
for (const f of ['plan-rules', 'pricing-calculator', 'tenant-key']) {
  const src = fs.readFileSync(path.join(root, 'src/lib', `${f}.ts`), 'utf8').replace("from './plan-rules'", "from './plan-rules.mts'");
  fs.writeFileSync(path.join(tmp, `${f}.mts`), src);
}

const filtro = process.argv[2] || '';
const pruebas = fs.readdirSync(dir).filter(f => f.endsWith('.test.mjs') && f.includes(filtro)).sort();
let fallidas = 0;
for (const p of pruebas) {
  console.log(`\n=== ${p} ===`);
  const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(dir, p)], { stdio: 'inherit', timeout: 180000 });
  if (r.status !== 0) { fallidas++; console.log(`>>> ${p} FALLÓ (código ${r.status ?? r.signal})`); }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${pruebas.length - fallidas}/${pruebas.length} archivos de prueba pasaron`);
process.exit(fallidas ? 1 : 0);
