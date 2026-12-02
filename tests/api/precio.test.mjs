// Compara el precio calculado en PHP (lib-precios.php) con el de TypeScript (pricing-calculator.ts).
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { calculateQuotePricing } from './.tmp-precio/pricing-calculator.mts';

const php = new PHP(await loadNodeRuntime('8.2', { emscriptenOptions: { processId: 1 } }));
php.mkdir('/www/api');
php.writeFile('/www/api/lib-precios.php', fs.readFileSync(fileURLToPath(new URL('../../public/api/lib-precios.php', import.meta.url)), 'utf8'));

const mods = [['SST'], ['SST', 'PESV'], ['SST', 'ENVIRONMENTAL'], ['ENVIRONMENTAL', 'HUELLA_CARBONO'], ['HUELLA_CARBONO'],
  ['SST', 'ENVIRONMENTAL', 'HUELLA_CARBONO'], ['ISO_14001', 'HUELLA_CARBONO'], ['SST', 'PESV', 'ISO_9001', 'ISO_45001'],
  ['SST', 'TRANSVERSAL'], ['SST', 'PESV', 'ENVIRONMENTAL'], ['ENVIRONMENTAL'], []];
const casos = [];
for (const w of [0, 1, 10, 11, 50, 51, 200, 201, 999]) for (const r of [0, 1, 3, 4, 5]) for (const m of mods)
  for (const mod of ['SOLO_SOFTWARE', 'SOFTWARE_TERCERIZACION']) for (const c of ['MENSUAL', 'ANUAL'])
    for (const sis of [['SST'], ['SST', 'PESV', 'AMBIENTAL', 'ISO']]) casos.push({ w, r, m, mod, c, sis });

php.writeFile('/www/casos.json', JSON.stringify(casos));
const res = await php.run({ code: `<?php define('AGAE_PRECIOS_LIB', true); require '/www/api/lib-precios.php';
$out = [];
foreach (json_decode(file_get_contents('/www/casos.json'), true) as $k) {
  $p = calcularPrecioPlan(['trabajadores'=>$k['w'],'claseRiesgo'=>$k['r'],'modulos'=>$k['m'],'modalidad'=>$k['mod'],'ciclo'=>$k['c'],'sistemasTercerizados'=>$k['sis']]);
  $out[] = [$p['totalConIva'], $p['requiereAsesor']];
}
echo json_encode($out);` });
const phpOut = JSON.parse(res.text);

let difs = 0;
casos.forEach((k, i) => {
  const ts = calculateQuotePricing({ workers: k.w, riskClass: k.r, selectedModules: k.m, serviceModality: k.mod, billingCycle: k.c, outsourcedSystems: k.sis });
  const [total, asesor] = phpOut[i];
  if (ts.totalWithIva !== total || ts.requiresCustomAdvisorQuote !== asesor) {
    if (difs < 10) console.log('DIFERENCIA', JSON.stringify(k), 'TS', ts.totalWithIva, ts.requiresCustomAdvisorQuote, 'PHP', total, asesor);
    difs++;
  }
});
console.log(`${casos.length} combinaciones comparadas, ${difs} diferencias`);
console.log(difs === 0 ? 'TODAS LAS PRUEBAS PASARON' : 'HAY DIFERENCIAS');
process.exit(difs ? 1 : 0);
