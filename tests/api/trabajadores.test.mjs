// Fusión de trabajadores por id en estado-empresa.php (PHP 8.2 real, WebAssembly).
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const API = fileURLToPath(new URL('../../public/api', import.meta.url));
const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
for (const f of ['estado-empresa.php', 'lib-estado-tenants.php', 'lib-auth-sesion.php']) php.writeFile(`/www/api/${f}`, fs.readFileSync(`${API}/${f}`, 'utf8'));
let fallos = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n}${!c ? '  → ' + String(e).slice(0, 300) : ''}`); if (!c) fallos++; };
const enc = new TextEncoder();
const T = (await php.run({ code: `<?php define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php'; echo sesionEmitirToken(['usuario'=>'admin.900222333','email'=>'a@a.com','nit'=>'900222333','empresa'=>'Prueba 2','rol'=>'cliente']);` })).text.trim();
const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${T}`, 'X-Auth-Token': T };
const guardar = async (state, extra = {}) => (await php.run({ scriptPath: '/www/api/estado-empresa.php', relativeUri: '/api/estado-empresa.php?accion=guardar&tenant=900222333', method: 'POST', headers: h, body: enc.encode(JSON.stringify({ tenantId: '900222333', state, ...extra })) })).text;
const obtener = async () => { const r = await php.run({ scriptPath: '/www/api/estado-empresa.php', relativeUri: '/api/estado-empresa.php?accion=obtener&tenant=900222333', method: 'GET', headers: h }); return JSON.parse(r.text).state?.workers || []; };
const w = (id, nombre, updatedAt) => ({ id, fullName: nombre, updatedAt });

let t = await guardar({ workers: [w('a', 'Ana', '2026-12-01T10:00:00Z'), w('b', 'Beto', '2026-12-01T10:00:00Z'), w('c', 'Caro', '2026-12-01T10:00:00Z')] });
check('guardado inicial de 3 trabajadores', (await obtener()).length === 3, t);

await guardar({ workers: [w('d', 'Dani', '2026-12-01T11:00:00Z')] });
let ws = await obtener();
check('un navegador con lista incompleta NO borra a los demás (el bug de prueba 2)', ws.length === 4 && ['a', 'b', 'c', 'd'].every(i => ws.some(x => x.id === i)), JSON.stringify(ws));
check('el trabajador nuevo queda primero', ws[0].id === 'd', JSON.stringify(ws.map(x => x.id)));

await guardar({ workers: [w('a', 'Ana Editada', '2026-12-01T12:00:00Z')] });
check('una edición más reciente se guarda', (await obtener()).find(x => x.id === 'a').fullName === 'Ana Editada');

await guardar({ workers: [w('a', 'Ana Vieja', '2026-12-01T09:00:00Z')] });
check('una copia VIEJA no pisa la edición más reciente', (await obtener()).find(x => x.id === 'a').fullName === 'Ana Editada');

await guardar({ workers: [w('b', 'Beto Retirado', '2026-12-01T10:00:00Z')] });
check('con la misma fecha gana el que llega', (await obtener()).find(x => x.id === 'b').fullName === 'Beto Retirado');

// Formatos mezclados: la plataforma guarda solo la fecha ("2026-12-02"); datos viejos pueden tener hora
await guardar({ workers: [w('c', 'Caro Con Hora', '2026-12-02 10:00:00')] });
await guardar({ workers: [w('c', 'Caro Mismo Dia', '2026-12-02')] });
check('mismo día con y sin hora: gana el que llega', (await obtener()).find(x => x.id === 'c').fullName === 'Caro Mismo Dia');
await guardar({ workers: [w('c', 'Caro Ayer', '2026-12-01T23:59:59.000Z')] });
check('un día anterior no pisa el guardado', (await obtener()).find(x => x.id === 'c').fullName === 'Caro Mismo Dia');
await guardar({ workers: [w('c', 'Caro Sin Fecha')] });
check('sin updatedAt se acepta (compatibilidad)', (await obtener()).find(x => x.id === 'c').fullName === 'Caro Sin Fecha');

await guardar({ workers: [] });
check('una lista vacía no borra nada', (await obtener()).length === 4);

// El mismo Excel importado 3 veces: misma cédula con ids distintos → queda una sola copia
await guardar({ workers: [
  { ...w('wrk-300-0', 'Juan Copia 3', '2026-12-02'), docNumber: '1.019.053.368' },
  { ...w('wrk-200-0', 'Juan Copia 2', '2026-12-02'), docNumber: '1019053368' },
  { ...w('wrk-100-0', 'Juan Original', '2026-12-02'), docNumber: '1019053368' }
] });
ws = await obtener();
let juanes = ws.filter(x => String(x.docNumber).replace(/\D/g, '') === '1019053368');
check('copias con la misma cédula: queda una sola (la más antigua en empate)', juanes.length === 1 && juanes[0].id === 'wrk-100-0', JSON.stringify(juanes));
await guardar({ workers: [{ ...w('wrk-300-0', 'Juan Editado Despues', '2026-12-03'), docNumber: '1019053368' }] });
juanes = (await obtener()).filter(x => String(x.docNumber).replace(/\D/g, '') === '1019053368');
check('si una copia tiene una edición más reciente, esa se conserva', juanes.length === 1 && juanes[0].fullName === 'Juan Editado Despues', JSON.stringify(juanes));
check('los trabajadores sin cédula repetida no se tocan', ['a', 'b', 'c', 'd'].every(i => ws.some(x => x.id === i)));

await guardar({ workers: [] }, { allowEmptyWorkers: true });
check('purgar (allowEmptyWorkers) sí vacía la base', (await obtener()).length === 0);

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
