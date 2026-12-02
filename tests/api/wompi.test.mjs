// Pruebas de seguridad de wompi.php con PHP 8.2 real (WebAssembly). Sin red: la API de Wompi no responde.
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';
import crypto from 'node:crypto';

import { fileURLToPath } from 'node:url';
const API = fileURLToPath(new URL('../../public/api', import.meta.url));
const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
for (const f of ['wompi.php', 'lib-precios.php', 'lib-auth-sesion.php']) php.writeFile(`/www/api/${f}`, fs.readFileSync(`${API}/${f}`, 'utf8'));

let fallos = 0;
const check = (n, c, extra = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n}${!c ? '  → ' + String(extra).slice(0, 300) : ''}`); if (!c) fallos++; };
const enc = new TextEncoder();
const call = async (query, body) => {
  const r = await php.run({ scriptPath: '/www/api/wompi.php', relativeUri: `/api/wompi.php?${query}`, method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: enc.encode(JSON.stringify(body)) });
  let json = null; try { json = JSON.parse(r.text); } catch { /* */ }
  return { status: r.httpStatusCode, json, text: r.text };
};
const cfg = () => JSON.parse(php.readFileAsText('/www/api/data-superadmin-config.php').replace(/^[^{]*/, ''));
const writeCfg = (c) => php.writeFile('/www/api/data-superadmin-config.php', '<?php http_response_code(404); exit; ?>\n' + JSON.stringify(c));

// Empresa 900123456 bloqueada por mora; pasarela en modo SIMULADO (sin llaves)
writeCfg({ empresasBloqueadas: { '900123456': { motivo: 'MORA' } }, controlPagos: {} });

let r = await call('accion=confirmar_pago', { reference: 'x', transactionId: 'SIM-1', nit: '900123456', status: 'APPROVED' });
check('SIMULADO: un "APPROVED" del navegador NO desbloquea la empresa', r.json?.cuentaActivadaYAlDia === false && cfg().empresasBloqueadas['900123456'], r.text);

// Llaves reales configuradas: sin respuesta de la API de Wompi no se aprueba nada
const c1 = cfg();
c1.wompiConfig = { activo: true, modo: 'SANDBOX', publicKey: 'pub_test_x', integritySecret: 'int', eventsSecret: 'evsecret' };
writeCfg(c1);
r = await call('accion=confirmar_pago', { reference: 'AGAE-900123456-20261202120000-ABCDEF', transactionId: '123-abc', nit: '900123456', status: 'APPROVED' });
check('con llaves reales: sin verificación de Wompi no se aprueba', r.json?.cuentaActivadaYAlDia === false && cfg().empresasBloqueadas['900123456'], r.text);

// Webhook sin firma → rechazado
const tx = { id: 't1', reference: 'AGAE-900123456-20261202120000-ABCDEF', status: 'APPROVED', amount_in_cents: 14280000, currency: 'COP', payment_method_type: 'CARD', customer_data: { legal_id: '999' } };
r = await call('accion=webhook', { event: 'transaction.updated', data: { transaction: tx }, timestamp: 1 });
check('webhook SIN firma → 401', r.status === 401 && cfg().empresasBloqueadas['900123456'], r.text);

// Webhook con firma inválida → rechazado
const props = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'];
r = await call('accion=webhook', { event: 'transaction.updated', data: { transaction: tx }, timestamp: 1, signature: { properties: props, checksum: 'deadbeef' } });
check('webhook con firma inválida → 401', r.status === 401, r.text);

// Webhook con firma válida → activa la empresa de la REFERENCIA (no la del legal_id)
const checksum = crypto.createHash('sha256').update(`t1APPROVED14280000` + '1' + 'evsecret').digest('hex');
r = await call('accion=webhook', { event: 'transaction.updated', data: { transaction: tx }, timestamp: 1, signature: { properties: props, checksum } });
const c2 = cfg();
check('webhook firmado por Wompi desbloquea la empresa de la referencia', r.json?.ok === true && !c2.empresasBloqueadas['900123456'] && c2.controlPagos['900123456']?.estadoPago === 'AL_DIA', r.text);
check('el legal_id del cliente no decide la empresa', !c2.controlPagos['999'], JSON.stringify(c2.controlPagos));

// Referencia no generada por el servidor → no activa nada aunque esté firmada
const tx2 = { ...tx, id: 't2', reference: 'FALSA-800555111' };
const checksum2 = crypto.createHash('sha256').update(`t2APPROVED14280000` + '1' + 'evsecret').digest('hex');
r = await call('accion=webhook', { event: 'transaction.updated', data: { transaction: tx2 }, timestamp: 1, signature: { properties: props, checksum: checksum2 } });
check('referencia ajena no activa ninguna empresa', !cfg().controlPagos['800555111'], r.text);

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
