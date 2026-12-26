// Aula Virtual pública: el servidor califica y deja el resultado en la bandeja de la empresa.
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const API = fileURLToPath(new URL('../../public/api', import.meta.url));
const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
for (const f of ['estado-empresa.php', 'lib-estado-tenants.php', 'lib-auth-sesion.php', 'aula-admin.php']) php.writeFile(`/www/api/${f}`, fs.readFileSync(`${API}/${f}`, 'utf8'));
let fallos = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n}${!c ? '  → ' + String(e).slice(0, 300) : ''}`); if (!c) fallos++; };
const enc = new TextEncoder();
const token = async (nit) => (await php.run({ code: `<?php define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php'; echo sesionEmitirToken(['usuario'=>'admin.${nit}','email'=>'a@a.com','nit'=>'${nit}','empresa'=>'E','rol'=>'cliente']);` })).text.trim();
const T = await token('900222333');
const TOTRA = await token('800555111');
const call = async (accion, method, body, headers = {}) => {
  const r = await php.run({ scriptPath: '/www/api/estado-empresa.php', relativeUri: `/api/estado-empresa.php?accion=${accion}&tenant=900222333`, method,
    headers: { 'Content-Type': 'application/json', ...headers }, body: body ? enc.encode(JSON.stringify(body)) : undefined });
  let json = null; try { json = JSON.parse(r.text); } catch { /* */ }
  return { status: r.httpStatusCode, json, text: r.text };
};
const auth = t => ({ Authorization: `Bearer ${t}`, 'X-Auth-Token': t });

// La empresa publica un curso de 4 preguntas (mínimo 75 %) y uno sin publicar
let r = await call('guardar', 'POST', { tenantId: '900222333', state: {
  organization: { name: 'Prueba 2', nit: '900222333' },
  trainingState: { virtualCourses: [
    { id: 'CUR-1', title: 'Inducción', isPublished: true, minPassingPercentage: 75, durationMinutes: 120, facilitatorName: 'Líder SST',
      questions: [0, 1, 2, 3].map(i => ({ id: `q${i}`, question: `P${i}`, options: ['a', 'b', 'c'], correctAnswerIndex: i % 3, explanation: 'porque sí' })) },
    { id: 'CUR-BORRADOR', title: 'Borrador', isPublished: false, questions: [] }
  ] },
  aulaResultadosPendientes: [{ id: 'falso', passed: true }]
} }, auth(T));
check('la empresa guarda su catálogo', r.json?.ok === true, r.text);

r = await call('aula_publica', 'GET');
const q0 = r.json?.state?.trainingState?.virtualCourses?.[0]?.questions?.[0] || {};
check('el catálogo público NO revela la respuesta correcta', !('correctAnswerIndex' in q0) && !('explanation' in q0) && q0.question === 'P0', JSON.stringify(q0));

const base = { courseId: 'CUR-1', docNumber: '1.023.935.665', workerName: 'Maira López' };
r = await call('aula_registrar_resultado', 'POST', { ...base, scorePercentage: 100, answers: { q0: 0, q1: 2, q2: 2, q3: 1 } });
check('el puntaje lo calcula el servidor (2 de 4 = 50 %, ignora el 100 enviado)', r.json?.ok === true && r.json.scorePercentage === 50 && r.json.passed === false && !r.json.certificate, r.text);

r = await call('aula_registrar_resultado', 'POST', { ...base, answers: { q0: 0, q1: 1, q2: 2, q3: 0 } });
check('con todas correctas aprueba y recibe certificado', r.json?.passed === true && /^AGA-CAP-\d{4}-[0-9A-F]{6}$/.test(r.json.certificate?.code || '') && r.json.certificate.hours === 2, r.text);
const codigo = r.json?.certificate?.code;

r = await call('aula_registrar_resultado', 'POST', { ...base, courseId: 'CUR-BORRADOR', answers: {} });
check('un curso no publicado no acepta resultados', r.status === 404, r.text);
r = await call('aula_registrar_resultado', 'POST', { courseId: 'CUR-1', docNumber: '', workerName: '', answers: {} });
check('sin documento ni nombre → 422', r.status === 422, r.text);

r = await call('obtener', 'GET', null, auth(T));
const bandeja = r.json?.state?.aulaResultadosPendientes || [];
check('la bandeja tiene los 2 resultados (el falso enviado por el navegador se ignoró)', bandeja.length === 2 && !bandeja.some(x => x.id === 'falso'), JSON.stringify(bandeja));
check('el resultado aprobado conserva el código del certificado', bandeja.some(x => x.certificateCode === codigo && x.docNumber === '1023935665'), JSON.stringify(bandeja));

for (let i = 0; i < 8; i++) await call('aula_registrar_resultado', 'POST', { ...base, answers: {} });
r = await call('aula_registrar_resultado', 'POST', { ...base, answers: {} });
check('más de 10 envíos por hora del mismo documento → 429', r.status === 429, r.text);

r = await call('aula_confirmar_resultados', 'POST', { ids: bandeja.map(x => x.id) }, auth(TOTRA));
check('otra empresa no puede vaciar la bandeja → 403', r.status === 403, r.text);
r = await call('aula_confirmar_resultados', 'POST', { ids: [bandeja[0].id] });
check('sin sesión no se puede confirmar → 401', r.status === 401, r.text);
r = await call('aula_confirmar_resultados', 'POST', { ids: [bandeja[0].id] }, auth(T));
const quedan = (await call('obtener', 'GET', null, auth(T))).json?.state?.aulaResultadosPendientes || [];
check('la empresa confirma un resultado y sale de la bandeja', r.json?.ok === true && !quedan.some(x => x.id === bandeja[0].id) && quedan.length === 9, JSON.stringify(quedan.map(x => x.id)));

r = await call('guardar', 'POST', { tenantId: '900222333', state: { aulaResultadosPendientes: [] } }, auth(T));
const tras = (await call('obtener', 'GET', null, auth(T))).json?.state?.aulaResultadosPendientes || [];
check('un guardado normal no puede vaciar ni reescribir la bandeja', tras.length === 9, tras.length);

// Aula Virtual Global (Super-Admin): cursos para todas o empresas específicas
const adminToken = (await php.run({ code: `<?php define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php'; $p=['rol'=>'superadmin','sub'=>'root','iat'=>time(),'exp'=>time()+3600]; $b=sesionB64(json_encode($p)); echo $b.'.'.sesionB64(hash_hmac('sha256',$b,sesionLeerSecreto(),true));` })).text.trim();
const callAdmin = async (accion, method, body, headers = {}) => {
  const res = await php.run({ scriptPath: '/www/api/aula-admin.php', relativeUri: `/api/aula-admin.php?accion=${accion}`, method,
    headers: { 'Content-Type': 'application/json', ...headers }, body: body ? enc.encode(JSON.stringify(body)) : undefined });
  let json = null; try { json = JSON.parse(res.text); } catch { /* */ }
  return { status: res.httpStatusCode, json, text: res.text };
};
const adminHeaders = { Authorization: `Bearer ${adminToken}`, 'X-Admin-Token': adminToken };

r = await callAdmin('guardar', 'POST', { curso: { title: 'Intruso' } }, auth(T));
check('cliente normal no puede crear curso global → 403', r.status === 403, r.text);

r = await callAdmin('guardar', 'POST', { curso: {
  id: 'CUR-GLOB-1', title: 'Curso Global SST', durationMinutes: 60, minPassingPercentage: 75, isPublished: true, targetType: 'ALL',
  questions: [{ id: 'qg1', question: 'PG1', options: ['a', 'b'], correctAnswerIndex: 1, explanation: 'ok' }]
} }, adminHeaders);
check('Super-Admin crea curso global para TODAS las empresas', r.json?.ok === true && r.json.curso?.targetType === 'ALL', r.text);

r = await callAdmin('guardar', 'POST', { curso: {
  id: 'CUR-ESP-1', title: 'Curso Solo 900222333', durationMinutes: 60, minPassingPercentage: 75, isPublished: true, targetType: 'SPECIFIC', targetNits: ['900222333'],
  questions: [{ id: 'qe1', question: 'PE1', options: ['a', 'b'], correctAnswerIndex: 0 }]
} }, adminHeaders);
check('Super-Admin crea curso dirigido a empresa específica', r.json?.ok === true && r.json.curso?.targetType === 'SPECIFIC', r.text);

const listA = await callAdmin('listar', 'GET', null, auth(T));
const listB = await callAdmin('listar', 'GET', null, auth(TOTRA));
check('empresa 900222333 recibe ambos cursos sin respuestas correctas', (listA.json?.cursos?.length === 2) && !('correctAnswerIndex' in (listA.json?.cursos?.[0]?.questions?.[0] || {})), listA.text);
check('empresa 800555111 solo recibe el curso global ALL', listB.json?.cursos?.length === 1 && listB.json.cursos[0].id === 'CUR-GLOB-1', listB.text);

const pubA = await call('aula_publica', 'GET');
check('aula_publica incluye cursos globales asignados a la empresa', (pubA.json?.state?.trainingState?.virtualCourses || []).some(c => c.id === 'CUR-GLOB-1') && (pubA.json?.state?.trainingState?.virtualCourses || []).some(c => c.id === 'CUR-ESP-1'), pubA.text);

const evalGlob = await call('aula_registrar_resultado', 'POST', { courseId: 'CUR-GLOB-1', docNumber: '99887766', workerName: 'Carlos Ruiz', answers: { qg1: 1 } });
check('evaluación de curso global se califica en servidor y emite certificado', evalGlob.json?.passed === true && /^AGA-CAP-\d{4}-[0-9A-F]{6}$/.test(evalGlob.json.certificate?.code || ''), evalGlob.text);

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
