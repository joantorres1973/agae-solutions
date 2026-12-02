// Guardado de data-superadmin-config.php (compartido por admin-master, wompi, auth y auth-email).
// Nota: en WebAssembly flock no bloquea de verdad; aquí se prueba que leer → modificar → guardar
// conserve los datos. El bloqueo real se verifica en el servidor (Linux).
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const API = fileURLToPath(new URL('../../public/api', import.meta.url));
const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
for (const f of ['lib-auth-sesion.php', 'wompi.php', 'lib-precios.php']) php.writeFile(`/www/api/${f}`, fs.readFileSync(`${API}/${f}`, 'utf8'));
let fallos = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n}${!c ? '  → ' + String(e).slice(0, 300) : ''}`); if (!c) fallos++; };
const cfg = () => JSON.parse(php.readFileAsText('/www/api/data-superadmin-config.php').replace(/^[^{]*/, ''));
php.writeFile('/www/api/data-superadmin-config.php', '<?php http_response_code(404); exit; ?>\n' + JSON.stringify({
  empresasBloqueadas: { '900111222': { motivo: 'MORA' }, '900333444': { motivo: 'MORA' } }, controlPagos: { x: 1 }, transaccionesWompi: {} }));

const r = await php.run({ code: `<?php define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php';
superAdminConfigBloquear();
$t = file_get_contents('/www/api/data-superadmin-config.php'); $c = json_decode(substr($t, strpos($t, '{')), true);
unset($c['empresasBloqueadas']['900111222']);
$ok = superAdminConfigGuardarSeguro($c);
superAdminConfigLiberar();
echo $ok ? 'ok' : 'fallo';` });
check('leer → modificar → guardar con el bloqueo de la petición', r.text.trim() === 'ok', r.text + r.errors);
const c1 = cfg();
check('el desbloqueo de una empresa se guarda', !c1.empresasBloqueadas['900111222'] && c1.empresasBloqueadas['900333444'], JSON.stringify(c1));
check('las demás secciones se conservan', c1.controlPagos?.x === 1 && !!c1.updatedAt, JSON.stringify(c1));
check('no quedan archivos temporales', !php.listFiles('/www/api').some(f => f.includes('.tmp.')), php.listFiles('/www/api').join(','));

// Dos pagos creados uno tras otro: ninguna transacción se pierde
const enc = new TextEncoder();
for (const nit of ['901000001', '901000002']) {
  await php.run({ scriptPath: '/www/api/wompi.php', relativeUri: '/api/wompi.php?accion=crear_transaccion', method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: enc.encode(JSON.stringify({ nit, trabajadores: 10, claseRiesgo: 1, modulos: ['SST'], origen: 'CHECKOUT' })) });
}
const tx = Object.values(cfg().transaccionesWompi || {});
check('dos pagos seguidos quedan ambos registrados', tx.length === 2, JSON.stringify(tx.map(t => t.reference)));
check('el bloqueo de empresas sigue intacto tras los pagos', !!cfg().empresasBloqueadas['900333444']);

// Bloqueo único y reentrante para configuración + cuentas
const r2 = await php.run({ code: `<?php define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php';
superAdminConfigBloquear(); superAdminConfigBloquear();
superAdminConfigLiberar(); $sigue = !empty($GLOBALS['agaeConfigLockHandle']);
superAdminConfigLiberar(); $suelto = empty($GLOBALS['agaeConfigLockHandle']);
$ok = usuariosClientesGuardarSeguro([['usuario' => 'admin.1', 'nit' => '1'], ['usuario' => 'admin.2', 'nit' => '2']]);
echo json_encode(['sigue' => $sigue, 'suelto' => $suelto, 'ok' => $ok, 'trasGuardar' => empty($GLOBALS['agaeConfigLockHandle'])]);` });
const e2 = JSON.parse(r2.text);
check('el bloqueo es reentrante (Bloquear×2, Liberar×1 → sigue puesto)', e2.sigue === true, r2.text);
check('con el último Liberar se suelta', e2.suelto === true, r2.text);
check('guardar cuentas no deja el bloqueo puesto', e2.ok === true && e2.trasGuardar === true, r2.text);
const us = JSON.parse(php.readFileAsText('/www/api/data-usuarios-clientes.php').replace(/^[^{]*/, '')).usuarios;
check('el archivo de cuentas queda válido y protegido', us.length === 2 && php.readFileAsText('/www/api/data-usuarios-clientes.php').startsWith('<?php http_response_code(404)'), JSON.stringify(us));

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
