// Pruebas de seguridad de los endpoints de módulos (paso 3b) con PHP 8.2 real (WebAssembly).
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';

import { fileURLToPath } from 'node:url';
const API = fileURLToPath(new URL('../../public/api', import.meta.url));
const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
for (const f of ['lib-auth-sesion.php', 'lib-modulos.php', 'reportes.php', 'sociodemografico.php', 'encuestas.php',
  'inspecciones.php', 'copasst.php', 'sugerencias.php', 'ia-gemini.php', 'auth-email.php', 'lib-correo.php']) {
  php.writeFile(`/www/api/${f}`, fs.readFileSync(`${API}/${f}`, 'utf8'));
}

let fallos = 0;
const check = (nombre, cond, extra = '') => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${nombre}${!cond && extra ? '  → ' + String(extra).slice(0, 260) : ''}`);
  if (!cond) fallos++;
};
const enc = new TextEncoder();
async function call(script, method, query, body, headers = {}) {
  const r = await php.run({
    scriptPath: `/www/api/${script}`,
    relativeUri: `/api/${script}?${query}`,
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? enc.encode(JSON.stringify(body)) : undefined
  });
  let json = null;
  try { json = JSON.parse(r.text); } catch { /* */ }
  return { status: r.httpStatusCode, json, text: r.text };
}
const tok = async (payloadPhp) => (await php.run({ code: `<?php
define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php';
${payloadPhp}` })).text.trim();
const A = await tok(`echo sesionEmitirToken(['usuario'=>'admin.900123456','email'=>'a@empresa-a.com','nit'=>'900.123.456-7','empresa'=>'Empresa A','rol'=>'cliente']);`);
const B = await tok(`echo sesionEmitirToken(['usuario'=>'admin.800555111','email'=>'b@empresa-b.com','nit'=>'800555111','empresa'=>'Empresa B','rol'=>'cliente']);`);
const ADM = await tok(`$p=['rol'=>'superadmin','sub'=>'root','iat'=>time(),'exp'=>time()+3600]; $b=sesionB64(json_encode($p)); echo $b.'.'.sesionB64(hash_hmac('sha256',$b,sesionLeerSecreto(),true));`);
const hA = { 'X-Auth-Token': A }, hB = { 'X-Auth-Token': B }, hAdm = { 'X-Admin-Token': ADM };
const TA = '900123456', TB = '800555111';

// ------------------------------------------------------------------ reportes
console.log('--- reportes.php');
let r = await call('reportes.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, report: { id: 'r1', consecutive: 'QR-1', description: 'original' } });
check('QR público crea reporte', r.json?.ok === true, r.text);
r = await call('reportes.php', 'GET', `accion=listar&tenant=${TA}`);
check('listar sin sesión → 401', r.status === 401, r.text);
r = await call('reportes.php', 'GET', `accion=listar&tenant=default`);
check('listar tenant=default sin sesión → 401 (antes devolvía TODAS las empresas)', r.status === 401, r.text);
r = await call('reportes.php', 'GET', `accion=listar&tenant=${TA}`, null, hA);
check('empresa A ve su reporte', r.json?.reports?.length === 1, r.text);
r = await call('reportes.php', 'GET', `accion=listar&tenant=${TA}`, null, hB);
check('empresa B NO ve reportes de A (aunque pida tenant de A)', r.json?.reports?.length === 0, r.text);
r = await call('reportes.php', 'GET', `accion=listar&tenant=default`, null, hB);
check('empresa B con tenant=default no ve nada ajeno', r.json?.reports?.length === 0, r.text);
r = await call('reportes.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, report: { id: 'r1', description: 'ALTERADO' } });
check('anónimo no puede reemplazar un reporte existente', r.json?.duplicado === true, r.text);
r = await call('reportes.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, report: { id: 'r2', consecutive: 'QR-1', description: 'otro celular' } });
r = await call('reportes.php', 'GET', `accion=listar`, null, hA);
check('mismo consecutivo desde otro celular ya no borra el primero', r.json?.reports?.length === 2 && r.json.reports.some(x => x.id === 'r1' && x.description === 'original'), r.text);
r = await call('reportes.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, report: { id: 'r1', description: 'gestionado' } }, hA);
r = await call('reportes.php', 'GET', `accion=listar`, null, hA);
check('la empresa dueña sí puede actualizar su reporte', r.json?.reports?.some(x => x.id === 'r1' && x.description === 'gestionado'), r.text);
r = await call('reportes.php', 'GET', `accion=listar`, null, hAdm);
check('Super-Admin ve todos', r.json?.reports?.length === 2, r.text);

// ------------------------------------------------------------- sociodemografico
console.log('--- sociodemografico.php');
r = await call('sociodemografico.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, response: { docNumber: '1020', firstName: 'Ana', lastName: 'Ruiz' } });
check('enlace público registra perfil', r.json?.ok === true, r.text);
r = await call('sociodemografico.php', 'POST', `accion=guardar&tenant=${TB}`, { tenantId: TB, response: { docNumber: '1020', firstName: 'Otra', lastName: 'Persona' } });
r = await call('sociodemografico.php', 'GET', `accion=listar&tenant=${TA}`);
check('listar perfiles sin sesión → 401', r.status === 401, r.text);
r = await call('sociodemografico.php', 'GET', `accion=listar&tenant=${TA}`, null, hA);
check('A ve solo su perfil (misma cédula en B no lo pisa)', r.json?.responses?.length === 1 && r.json.responses[0].firstName === 'Ana', r.text);
r = await call('sociodemografico.php', 'POST', `accion=limpiar&tenant=${TA}`);
check('limpiar sin sesión → 401', r.status === 401, r.text);
r = await call('sociodemografico.php', 'POST', `accion=limpiar&tenant=${TA}`, null, hB);
r = await call('sociodemografico.php', 'GET', `accion=listar`, null, hA);
check('B limpiando (aun pidiendo tenant de A) no borra lo de A', r.json?.responses?.length === 1, r.text);
await call('sociodemografico.php', 'POST', `accion=guardar&tenant=${TB}`, { tenantId: TB, response: { docNumber: '3030', firstName: 'Beto', lastName: 'B' } });
r = await call('sociodemografico.php', 'POST', `accion=limpiar`, null, hA);
r = await call('sociodemografico.php', 'GET', `accion=listar`, null, hA);
const r2 = await call('sociodemografico.php', 'GET', `accion=listar`, null, hB);
check('A limpia lo suyo y B conserva lo suyo', r.json?.responses?.length === 0 && r2.json?.responses?.length === 1, r.text + r2.text);

// ------------------------------------------------------------------- encuestas
console.log('--- encuestas.php');
r = await call('encuestas.php', 'POST', `accion=guardar_preguntas`, { questions: [{ id: 'X' }] });
check('guardar preguntas sin sesión → 401', r.status === 401, r.text);
r = await call('encuestas.php', 'POST', `accion=guardar_preguntas`, { questions: [{ id: 'QA1', text: 'Pregunta A' }] }, hA);
check('A guarda sus preguntas', r.json?.ok === true, r.text);
r = await call('encuestas.php', 'GET', `accion=listar&tenant=${TA}`);
check('página pública recibe las preguntas de A y ninguna respuesta', r.json?.questions?.[0]?.id === 'QA1' && r.json?.responses?.length === 0, r.text);
r = await call('encuestas.php', 'GET', `accion=listar&tenant=${TB}`);
check('las preguntas de A no aparecen para B', r.json?.questions?.[0]?.id !== 'QA1', r.text);
r = await call('encuestas.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, response: { id: 'e1', workerDocument: '55', answers: { QA1: 'SI' }, submittedAt: '2026-12-02' } });
check('trabajador responde la encuesta (público)', r.json?.ok === true, r.text);
r = await call('encuestas.php', 'GET', `accion=listar`, null, hA);
const encB = await call('encuestas.php', 'GET', `accion=listar`, null, hB);
check('A ve la respuesta; B no', r.json?.responses?.length === 1 && encB.json?.responses?.length === 0, r.text + encB.text);
r = await call('encuestas.php', 'POST', `accion=limpiar`);
check('limpiar sin sesión → 401 (antes borraba TODAS las empresas)', r.status === 401, r.text);
await call('encuestas.php', 'POST', `accion=limpiar`, null, hB);
r = await call('encuestas.php', 'GET', `accion=listar`, null, hA);
check('B limpiando no borra las respuestas de A', r.json?.responses?.length === 1, r.text);

// ---------------------------------------------------------------- inspecciones
console.log('--- inspecciones.php');
r = await call('inspecciones.php', 'POST', `accion=programar`, { record: { id: 'i1', code: 'INS-1', status: 'PROGRAMADA' }, tenantId: TA });
check('programar sin sesión → 401', r.status === 401, r.text);
r = await call('inspecciones.php', 'POST', `accion=programar`, { record: { id: 'i1', code: 'INS-1', status: 'PROGRAMADA' }, tenantId: TA }, hA);
check('A programa inspección', r.json?.ok === true && r.json.record.tenantId === TA, r.text);
r = await call('inspecciones.php', 'GET', `accion=obtener&id=INS-1&tenant=${TA}`);
check('celular abre la inspección con el enlace de su empresa', r.json?.record?.id === 'i1', r.text);
r = await call('inspecciones.php', 'GET', `accion=obtener&id=INS-1&tenant=${TB}`);
check('con el tenant de otra empresa → 404', r.status === 404, r.text);
r = await call('inspecciones.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, record: { id: 'i1', code: 'INS-1', status: 'REALIZADA' }, findings: [{ code: 'HAL-1', title: 'A' }] });
check('celular completa la inspección', r.json?.ok === true && r.json.findingsCount === 1, r.text);
r = await call('inspecciones.php', 'POST', `accion=guardar&tenant=${TA}`, { tenantId: TA, record: { id: 'i1', code: 'INS-1', status: 'REALIZADA', notas: 'ALTERADA' } });
check('anónimo no reemplaza una inspección ya realizada', r.json?.duplicado === true, r.text);
r = await call('inspecciones.php', 'POST', `accion=guardar&tenant=${TB}`, { tenantId: TB, record: { id: 'i9', code: 'INS-1', status: 'REALIZADA' }, findings: [{ code: 'HAL-1', title: 'B' }] });
check('hallazgo HAL-1 de B ya no lo bloquea el HAL-1 de A', r.json?.findingsCount === 1, r.text);
r = await call('inspecciones.php', 'GET', `accion=listar`);
check('listar sin sesión → 401', r.status === 401, r.text);
r = await call('inspecciones.php', 'GET', `accion=listar&tenant=${TB}`, null, hA);
check('A ve solo lo suyo (1 inspección, 1 hallazgo)', r.json?.records?.length === 1 && r.json?.findings?.length === 1 && r.json.findings[0].title === 'A', r.text);

// --------------------------------------------------------------------- copasst
console.log('--- copasst.php');
const elec = { nit: '900.123.456-7', token: 'COPASST-900', candidates: [], voterCensus: [{ id: 'w1', docNumber: '77', name: 'Votante' }], isVotingOpen: true };
r = await call('copasst.php', 'POST', `accion=sync_election`, elec);
check('sync_election sin sesión → 401 (antes cualquiera con el enlace reiniciaba la votación)', r.status === 401, r.text);
r = await call('copasst.php', 'POST', `accion=sync_election`, elec, hB);
check('sync_election con sesión de OTRA empresa → 403', r.status === 403, r.text);
r = await call('copasst.php', 'POST', `accion=sync_election`, elec, hA);
check('sync_election de la empresa dueña → ok', r.json?.ok === true, r.text);
r = await call('copasst.php', 'GET', `accion=get_admin_sync&nit=${encodeURIComponent('900.123.456-7')}&token=COPASST-900`);
check('get_admin_sync sin sesión → 401', r.status === 401, r.text);
r = await call('copasst.php', 'GET', `accion=get_admin_sync&nit=${encodeURIComponent('900.123.456-7')}&token=COPASST-900`, null, hA);
check('get_admin_sync de la empresa dueña → ok', r.json?.ok === true && r.json.exists === true, r.text);
r = await call('copasst.php', 'GET', `accion=get_public_state&nit=${encodeURIComponent('900.123.456-7')}&token=COPASST-900`);
check('la página pública de votación sigue funcionando', r.json?.ok === true, r.text);
r = await call('copasst.php', 'POST', `accion=validate_voter`, { nit: '900.123.456-7', token: 'COPASST-900', docNumber: '77' });
check('validar votante (público) sigue funcionando', r.json?.ok === true, r.text);

// ----------------------------------------------------------------- sugerencias
console.log('--- sugerencias.php');
r = await call('sugerencias.php', 'POST', `accion=enviar`, { asunto: 'x', mensaje: 'y' });
check('enviar sugerencia sin sesión → 401', r.status === 401, r.text);
r = await call('sugerencias.php', 'POST', `accion=enviar`, { asunto: 'Mejora', mensaje: 'Detalle', usuarioCorreo: 'falso@otro.com' }, hA);
check('A envía sugerencia; el correo sale de la sesión', r.json?.sugerencia?.usuarioCorreo === 'a@empresa-a.com', r.text);
const idSug = r.json?.sugerencia?.id;
r = await call('sugerencias.php', 'GET', `accion=listar&admin=1`);
check('listar admin=1 sin token de Super-Admin → 401', r.status === 401, r.text);
r = await call('sugerencias.php', 'GET', `accion=listar&admin=1&correo=a@empresa-a.com`, null, hB);
check('B no ve sugerencias de A (ni con admin=1 ni con ?correo=)', r.json?.sugerencias?.length === 0, r.text);
r = await call('sugerencias.php', 'GET', `accion=listar`, null, hA);
check('A ve su historial', r.json?.sugerencias?.length === 1, r.text);
r = await call('sugerencias.php', 'POST', `accion=actualizar_estado`, { id: idSug, estado: 'CERRADA' }, hA);
check('un cliente no puede responder sugerencias → 403', r.status === 403, r.text);
r = await call('sugerencias.php', 'GET', `accion=listar&admin=1`, null, hAdm);
check('Super-Admin ve todas', r.json?.sugerencias?.length === 1, r.text);
r = await call('sugerencias.php', 'POST', `accion=actualizar_estado`, { id: idSug, estado: 'RESUELTA', respuestaAdmin: 'Listo' }, hAdm);
check('Super-Admin responde', r.json?.sugerencia?.estado === 'RESUELTA', r.text);

// ------------------------------------------------------------------- ia-gemini
console.log('--- ia-gemini.php / auth-email.php');
r = await call('ia-gemini.php', 'POST', `accion=consultar`, { prompt: 'hola' });
check('consultar IA sin sesión → 401 (antes cualquiera gastaba la API Key)', r.status === 401, r.text);
r = await call('ia-gemini.php', 'POST', `accion=consultar`, { prompt: 'hola' }, hA);
check('consultar IA con sesión pasa el control', r.status !== 401, r.text);
r = await call('ia-gemini.php', 'POST', `accion=configurar`, { adminToken: A, provider: 'gemini', geminiApiKey: 'x' });
check('token de sesión NO sirve como Super-Admin en configurar IA', r.status === 401, r.text);

r = await call('auth-email.php', 'POST', `accion=notificar_reunion_copasst`, { date: '2026-12-10', recipients: [{ email: 'victima@x.com' }] });
check('notificar reunión sin sesión → 401', r.status === 401, r.text);
r = await call('auth-email.php', 'POST', `accion=enviar_ticket_compras`, { paraEmail: 'victima@x.com' });
check('ticket de compras sin sesión → 401', r.status === 401, r.text);
r = await call('auth-email.php', 'POST', `accion=confirmar_cambio`, { destinatario: 'victima@x.com', usuario: 'noexiste', nombre: '<a href=x>Phish</a>' });
check('confirmar_cambio no envía a correos arbitrarios', r.json?.enviado === false, r.text);

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
