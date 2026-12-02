// Votación con código por correo + precio calculado en el servidor (PHP 8.2 real, WebAssembly).
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';
import crypto from 'node:crypto';

import { fileURLToPath } from 'node:url';
const API = fileURLToPath(new URL('../../public/api', import.meta.url));
const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
for (const f of ['lib-auth-sesion.php', 'lib-modulos.php', 'lib-correo.php', 'lib-precios.php', 'copasst.php', 'wompi.php', 'auth-email.php']) {
  php.writeFile(`/www/api/${f}`, fs.readFileSync(`${API}/${f}`, 'utf8'));
}
let fallos = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n}${!c ? '  → ' + String(e).slice(0, 300) : ''}`); if (!c) fallos++; };
const enc = new TextEncoder();
const call = async (script, query, body, headers = {}) => {
  const r = await php.run({ scriptPath: `/www/api/${script}`, relativeUri: `/api/${script}?${query}`, method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers }, body: enc.encode(JSON.stringify(body)) });
  let json = null; try { json = JSON.parse(r.text); } catch { /* */ } return { status: r.httpStatusCode, json, text: r.text };
};
const A = (await php.run({ code: `<?php define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php'; echo sesionEmitirToken(['usuario'=>'admin.900123456','email'=>'a@a.com','nit'=>'900123456','empresa'=>'A','rol'=>'cliente']);` })).text.trim();

// --- Votación
const base = { nit: '900123456', token: 'cop-900123456-2026' };
let r = await call('copasst.php', 'accion=sync_election', { ...base, isVotingOpen: true,
  candidates: [{ id: 'c1', workerId: 'w9', workerName: 'Candidata', workflowStatus: 'CANDIDATO_HABILITADO' }],
  voterCensus: [{ id: 'w1', docNumber: '111', name: 'Ana Ruiz', email: 'ana@empresa.com' }, { id: 'w2', docNumber: '222', name: 'Beto Sin Correo', email: '' }] }, { 'X-Auth-Token': A });
check('la empresa abre la votación', r.json?.ok === true, r.text);

r = await call('copasst.php', 'accion=cast_vote_direct', { ...base, docNumber: '111', candidateId: 'c1' });
check('votar SOLO con la cédula ya no es posible (410)', r.status === 410, r.text);

r = await call('copasst.php', 'accion=request_otp', { ...base, docNumber: '222' });
check('trabajador sin correo: se le pide actualizarlo, sin código en pantalla', r.status === 422 && r.json?.sinCorreo === true && !('fallbackOtp' in (r.json || {})), r.text);

r = await call('copasst.php', 'accion=request_otp', { ...base, docNumber: '111' });
check('si el correo no sale, no se muestra el código (503, sin fallbackOtp)', r.status === 503 && !('fallbackOtp' in (r.json || {})) && !/\d{6}/.test(r.text), r.text);

r = await call('copasst.php', 'accion=validate_voter', { ...base, docNumber: '111' });
check('validar cédula ya no revela el nombre completo', r.json?.workerName === 'Ana', r.text);

// Código sembrado directamente (la simulación no puede enviar correos)
const ruta = '/www/api/data/copasst_900123456_cop-900123456-2026.json';
const proc = JSON.parse(php.readFileAsText(ruta));
proc.otps = { '111': { hash: crypto.createHash('sha256').update('123456').digest('hex'), expiresAt: Math.floor(Date.now() / 1000) + 600, intentos: 0 } };
php.writeFile(ruta, JSON.stringify(proc));

for (let i = 1; i <= 4; i++) {
  r = await call('copasst.php', 'accion=verify_otp_and_vote', { ...base, docNumber: '111', otp: '000000', candidateId: 'c1' });
}
check('código incorrecto informa intentos restantes', r.status === 401 && /1 intentos/.test(r.text), r.text);
r = await call('copasst.php', 'accion=verify_otp_and_vote', { ...base, docNumber: '111', otp: '000000', candidateId: 'c1' });
check('al 5.º intento fallido el código se anula (429)', r.status === 429, r.text);
r = await call('copasst.php', 'accion=verify_otp_and_vote', { ...base, docNumber: '111', otp: '123456', candidateId: 'c1' });
check('el código anulado ya no sirve ni siendo el correcto', r.status === 401, r.text);

const proc2 = JSON.parse(php.readFileAsText(ruta));
proc2.otps = { '111': { hash: crypto.createHash('sha256').update('654321').digest('hex'), expiresAt: Math.floor(Date.now() / 1000) + 600, intentos: 0 } };
php.writeFile(ruta, JSON.stringify(proc2));
r = await call('copasst.php', 'accion=verify_otp_and_vote', { ...base, docNumber: '111', otp: '654321', candidateId: 'c1' });
check('con el código correcto el voto queda registrado', r.json?.ok === true && !!r.json.receiptCode, r.text);
r = await call('copasst.php', 'accion=verify_otp_and_vote', { ...base, docNumber: '111', otp: '654321', candidateId: 'c1' });
check('no se puede votar dos veces', r.status === 409, r.text);

// --- Precio calculado por el servidor
r = await call('wompi.php', 'accion=crear_transaccion', { nit: '901000001', empresa: 'X', email: 'x@x.com', montoCop: 1000,
  trabajadores: 30, claseRiesgo: 2, modalidad: 'SOLO_SOFTWARE', ciclo: 'MENSUAL', modulos: ['SST', 'PESV'], origen: 'CHECKOUT' });
// 2 módulos × 380.000 − 10 % = 684.000 + IVA 19 % = 813.960
check('el servidor cobra la tarifa oficial aunque el navegador pida $1.000', r.json?.amountCop === 813960, r.text);
r = await call('wompi.php', 'accion=crear_transaccion', { nit: '901000001', montoCop: 1000, origen: 'CUENTA_BLOQUEADA',
  trabajadores: 30, modulos: ['SST', 'PESV'] });
check('tarifa de reactivación solo para empresas bloqueadas', r.json?.amountCop === 813960, r.text);
r = await call('wompi.php', 'accion=crear_transaccion', { nit: '901000001', trabajadores: 100, claseRiesgo: 5, modalidad: 'SOFTWARE_TERCERIZACION', modulos: ['SST'] });
check('plan que requiere asesor no se cobra en línea (422)', r.status === 422, r.text);

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
