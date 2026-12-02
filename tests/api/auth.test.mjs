// Pruebas de seguridad de auth.php, auth-email.php y estado-empresa.php con PHP 8.2 real (WebAssembly).
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';

import { fileURLToPath } from 'node:url';
const API = fileURLToPath(new URL('../../public/api', import.meta.url));
const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
for (const f of ['auth.php', 'auth-email.php', 'estado-empresa.php', 'lib-estado-tenants.php', 'lib-auth-sesion.php', 'lib-correo.php']) {
  php.writeFile(`/www/api/${f}`, fs.readFileSync(`${API}/${f}`, 'utf8'));
}
// SMTP desactivado para la prueba (sin config-correo.php el envío falla de forma controlada)

let fallos = 0;
const check = (nombre, cond, extra = '') => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${nombre}${extra ? '  → ' + String(extra).slice(0, 220) : ''}`);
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
const bearer = t => ({ Authorization: `Bearer ${t}`, 'X-Auth-Token': t });

// Cuenta existente de la empresa víctima (clave: Victima2026*)
const hashVictima = (await php.run({ code: `<?php
$s=random_bytes(16); $h=hash_pbkdf2('sha256','Victima2026*',$s,120000,32,true);
echo 'pbkdf2_sha256$120000$'.base64_encode($s).'$'.base64_encode($h);` })).text;
php.writeFile('/www/api/data-usuarios-clientes.php', '<?php http_response_code(404); exit; ?>\n' + JSON.stringify({
  usuarios: [{ usuario: 'admin.900123456', email: 'gerente@victima.com', clave: hashVictima, nombre: 'Gerente', empresa: 'Victima SAS', cargo: 'Gerente', nit: '900123456', rol: 'cliente', activo: true }]
}));
const usuarios = () => JSON.parse(php.readFileAsText('/www/api/data-usuarios-clientes.php').replace(/^[^{]*/, '')).usuarios;

// --- auth.php ---
let r = await call('auth.php', 'GET', 'accion=sesion&usuario=admin.900123456&nit=900123456');
check('sesion SIN token no entrega token ni datos', r.json?.ok === false && !r.json?.token && !r.json?.usuario, r.text);

r = await call('auth.php', 'POST', 'accion=ingresar', { usuario: 'admin.900123456', clave: 'mala' });
check('ingresar con clave incorrecta → 401', r.status === 401, r.text);

r = await call('auth.php', 'POST', 'accion=ingresar', { usuario: 'admin.900123456', clave: 'Victima2026*' });
const token = r.json?.token;
check('ingresar con clave correcta → token', r.status === 200 && !!token, r.text);
const payload = token ? JSON.parse(Buffer.from(token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()) : {};
check('token es de tipo sesion', payload.typ === 'sesion' && payload.sub === 'admin.900123456', JSON.stringify(payload));

r = await call('auth.php', 'GET', 'accion=sesion&usuario=admin.900123456&nit=900123456', null, bearer(token));
check('sesion CON token → ok + token renovado', r.json?.ok === true && !!r.json?.token, r.text);

r = await call('auth.php', 'GET', 'accion=sesion&usuario=admin.900123456', null, bearer(token.slice(0, -3) + 'abc'));
check('sesion con token ALTERADO → no autenticado', r.json?.ok === false && !r.json?.token, r.text);

r = await call('auth.php', 'POST', 'accion=establecer_clave_enlace', { token, clave: 'Atacante2026*' });
check('token de SESIÓN no sirve para cambiar la clave', r.status === 400, r.text);
r = await call('auth.php', 'POST', 'accion=ingresar', { usuario: 'admin.900123456', clave: 'Victima2026*' });
check('la clave de la víctima sigue funcionando', r.status === 200, r.text);

// Token de enlace legítimo (como lo emite auth-email.php) sí funciona
const tokenEnlace = (await php.run({ code: `<?php
define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php';
$p=['typ'=>'enlace','usuario'=>'admin.900123456','email'=>'gerente@victima.com','nombre'=>'Gerente','empresa'=>'Victima SAS','cargo'=>'Gerente','nit'=>'900123456','iat'=>time(),'exp'=>time()+3600];
$b=sesionB64(json_encode($p)); echo $b.'.'.sesionB64(hash_hmac('sha256',$b,sesionLeerSecreto(),true));` })).text;
r = await call('auth.php', 'POST', 'accion=verificar_token_clave', { token: tokenEnlace });
check('token de ENLACE legítimo se acepta', r.json?.ok === true, r.text);

// registrar_cliente: toma de control por NIT
r = await call('auth.php', 'POST', 'accion=registrar_cliente', { usuario: 'admin.900123456', email: 'atacante@evil.com', clave: 'Atacante2026*', nit: '900123456', empresa: 'X' });
check('registrar_cliente anónimo sobre empresa existente → 409', r.status === 409 && r.json?.codigo === 'CUENTA_EXISTENTE', r.text);
r = await call('auth.php', 'POST', 'accion=ingresar', { usuario: 'admin.900123456', clave: 'Atacante2026*' });
check('el atacante NO puede entrar con su clave', r.status === 401, r.text);

// Empresa nueva anónima sí se registra
r = await call('auth.php', 'POST', 'accion=registrar_cliente', { usuario: 'admin.800555111', email: 'nuevo@nueva.com', clave: 'Nueva2026*', nit: '800555111', empresa: 'Nueva SAS' });
check('registro anónimo de empresa NUEVA → ok', r.json?.ok === true, r.text);

// Usuario adicional creado por la empresa (con su sesión) no reemplaza al admin
r = await call('auth.php', 'POST', 'accion=registrar_cliente', { usuario: 'juan', email: 'juan@victima.com', clave: 'Juan2026*x', nit: '900123456', empresa: 'Victima SAS' }, bearer(token));
check('usuario adicional con sesión de la empresa → ok', r.json?.ok === true, r.text);
const us = usuarios();
check('el admin principal sigue existiendo junto a juan', us.some(u => u.usuario === 'admin.900123456' && u.email === 'gerente@victima.com') && us.some(u => u.usuario === 'juan'), us.map(u => u.usuario).join(','));
r = await call('auth.php', 'POST', 'accion=ingresar', { usuario: 'admin.900123456', clave: 'Victima2026*' });
check('el admin principal conserva su clave', r.status === 200, r.text);
r = await call('auth.php', 'POST', 'accion=ingresar', { usuario: 'juan', clave: 'Juan2026*x' });
const tokenJuan = r.json?.token;
check('juan puede entrar con su propia clave', r.status === 200 && !!tokenJuan, r.text);
r = await call('auth.php', 'GET', 'accion=sesion&usuario=juan', null, bearer(tokenJuan));
check('sesion de juan devuelve la cuenta de juan (no la del admin)', r.json?.usuario?.usuario === 'juan', r.text);

// Sesión de OTRA empresa no puede modificar la cuenta de la víctima
r = await call('auth.php', 'POST', 'accion=ingresar', { usuario: 'admin.800555111', clave: 'Nueva2026*' });
const tokenOtra = r.json?.token;
r = await call('auth.php', 'POST', 'accion=registrar_cliente', { usuario: 'admin.900123456', email: 'x@otra.com', clave: 'Otra2026*x', nit: '900123456' }, bearer(tokenOtra));
check('sesión de otra empresa no modifica la víctima → 409', r.status === 409, r.text);

// --- auth-email.php ---
r = await call('auth-email.php', 'POST', 'accion=recuperar_clave', { destinatario: 'atacante@evil.com', usuario: '900123456' });
check('recuperar_clave nunca devuelve el enlace a un anónimo', !r.json?.enlace, r.text);
check('recuperar_clave no envía al correo del atacante', !String(r.text).includes('atacante@evil.com'), r.text);
r = await call('auth-email.php', 'POST', 'accion=enviar_credenciales', { destinatario: 'atacante@evil.com', usuario: 'admin.900123456', clave: 'Atacante2026*', nit: '900123456', empresa: 'X' });
check('enviar_credenciales anónimo sobre empresa existente → 409', r.status === 409, r.text);
check('la víctima conserva su correo', usuarios().some(u => u.usuario === 'admin.900123456' && u.email === 'gerente@victima.com'));

// --- estado-empresa.php ---
r = await call('estado-empresa.php', 'GET', 'accion=obtener&tenant=900123456');
check('obtener SIN token → 401', r.status === 401, r.text);
r = await call('estado-empresa.php', 'POST', 'accion=guardar&tenant=900123456', { tenantId: '900123456', state: { workers: [{ id: 'x' }] } });
check('guardar SIN token → 401', r.status === 401, r.text);
r = await call('estado-empresa.php', 'POST', 'accion=guardar&tenant=900123456', {
  tenantId: '900123456',
  state: {
    workers: [{ id: 'w1', docNumber: '123' }],
    organization: { name: 'Victima SAS', nit: '900123456', logoUrl: '/logo.png' },
    trainingState: { virtualCourses: [{ id: 'c1', isPublished: true, title: 'Pub' }, { id: 'c2', isPublished: false, title: 'Borrador' }], certificates: [{ id: 'cert' }] }
  }
}, bearer(token));
check('guardar en la empresa propia → ok', r.json?.ok === true, r.text);
r = await call('estado-empresa.php', 'GET', 'accion=obtener&tenant=900123456', null, bearer(token));
check('obtener la empresa propia → datos', r.json?.state?.workers?.length === 1, r.text);
r = await call('estado-empresa.php', 'GET', 'accion=obtener&tenant=900123456', null, bearer(tokenJuan));
check('juan (misma empresa) lee los datos', r.json?.state?.workers?.length === 1, r.text);
r = await call('estado-empresa.php', 'GET', 'accion=obtener&tenant=900123456', null, bearer(tokenOtra));
check('OTRA empresa no puede leer → 403', r.status === 403, r.text);
r = await call('estado-empresa.php', 'POST', 'accion=guardar&tenant=900123456', { tenantId: '900123456', state: { workers: [] } }, bearer(tokenOtra));
check('OTRA empresa no puede escribir → 403', r.status === 403, r.text);
r = await call('estado-empresa.php', 'GET', 'accion=aula_publica&tenant=900123456');
const aula = r.json?.state;
check('aula_publica solo cursos publicados', aula?.trainingState?.virtualCourses?.length === 1 && aula.trainingState.virtualCourses[0].id === 'c1', r.text);
check('aula_publica sin trabajadores ni certificados', !aula?.workers && !aula?.trainingState?.certificates, r.text);

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
