// La llave de empresa del navegador (getSessionTenantKey) debe ser IGUAL a la del servidor
// (tenantClaveDeSesion): con ella se guardan los datos y se arman los enlaces públicos.
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getSessionTenantKey, normalizeNitKey } from './.tmp-precio/tenant-key.mts';

const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
php.writeFile('/www/api/lib-auth-sesion.php', fs.readFileSync(fileURLToPath(new URL('../../public/api/lib-auth-sesion.php', import.meta.url)), 'utf8'));

const sesiones = [
  { usuario: 'admin.prueba2', empresa: 'Prueba 2' },
  { usuario: 'prueba2', empresa: 'Prueba 2' },
  { usuario: 'juan', empresa: 'Prueba 2' },
  { usuario: 'admin.900123456', nit: '900.123.456-7', empresa: 'Victima SAS' },
  { usuario: 'maria', nit: 'NIT 900 123 456', empresa: 'X' },
  { usuario: 'ADMIN.Empresa-Uno', empresa: '' },
  { usuario: '', nit: '', empresa: 'Mi Ferretería & Cía' },
  { usuario: 'admin.1234567890123', empresa: 'Larga' }
];
php.writeFile('/www/s.json', JSON.stringify(sesiones.map(s => ({ sub: s.usuario, nit: s.nit ?? '', empresa: s.empresa }))));
const res = await php.run({ code: `<?php define('AGAE_AUTH_LIB', true); require '/www/api/lib-auth-sesion.php';
echo json_encode(array_map('tenantClaveDeSesion', json_decode(file_get_contents('/www/s.json'), true)));` });
const servidor = JSON.parse(res.text);

let fallos = 0;
sesiones.forEach((s, i) => {
  const cliente = getSessionTenantKey(s);
  const ok = cliente === servidor[i] && cliente !== '';
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${JSON.stringify(s)} → navegador "${cliente}" / servidor "${servidor[i]}"`);
  if (!ok) fallos++;
});
const ok2 = normalizeNitKey('prueba2') === 'prueba2' && normalizeNitKey('900.123.456-7') === '900123456';
console.log(`${ok2 ? 'OK  ' : 'FAIL'} "prueba2" no se reduce a "2"; un NIT con puntos y dígito se reduce a sus 9 dígitos`);
if (!ok2) fallos++;
console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos ? 1 : 0);
