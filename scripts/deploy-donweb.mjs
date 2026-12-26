/**
 * Script de despliegue directo a DonWeb (Ferozo) vía FTPS seguro con Node.js.
 * Sincroniza la carpeta local `out/` con `public_html/` en el servidor.
 * Uso: node scripts/deploy-donweb.mjs
 *
 * Lee credenciales automáticamente desde variables de entorno o `.env.local`.
 */

import * as ftp from 'basic-ftp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar .env.local si existe
const envLocalPath = path.resolve(__dirname, '..', '.env.local');
if (fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim();
      const v = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[k]) {
        process.env[k] = v;
      }
    }
  }
}

const FTP_HOST = process.env.DONWEB_FTP_HOST || 'c2622216.ferozo.com';
const FTP_USER = process.env.DONWEB_FTP_USER || 'c2622216';
const FTP_PASS = process.env.DONWEB_FTP_PASS || '';
const REMOTE_ROOT = 'public_html';
const LOCAL_DIR = path.resolve(__dirname, '..', 'out');

// Archivos de base de datos activa o configuración viva en producción que jamás se deben sobrescribir
const PROTECTED_FILES = new Set([
  'data-inspecciones.php',
  'data-reportes.php',
  'data-encuestas.php',
  'data-usuarios-clientes.php',
  'data-superadmin-config.php',
  'data-jwt-secret.php',
  'config-correo.php',
  'config-db.php',
  'agae_cloud.sqlite'
]);

function getAllFiles(dir, baseDir = dir) {
  let results = [];
  const list = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of list) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      results = results.concat(getAllFiles(fullPath, baseDir));
    } else {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      results.push({ fullPath, relPath, name: item.name });
    }
  }
  return results;
}

async function deploy() {
  if (!FTP_PASS) {
    console.error('Error: Falta DONWEB_FTP_PASS en .env.local o variables de entorno.');
    process.exit(1);
  }

  if (!fs.existsSync(LOCAL_DIR)) {
    console.error(`Error: La carpeta de compilación '${LOCAL_DIR}' no existe.`);
    console.error('Ejecuta primero: npm run build');
    process.exit(1);
  }

  const client = new ftp.Client();
  client.ftp.verbose = false;

  const connectFtp = async () => {
    await client.access({
      host: FTP_HOST,
      user: FTP_USER,
      password: FTP_PASS,
      secure: true,
      secureOptions: {
        rejectUnauthorized: false
      }
    });
  };

  console.log(`>> Conectando con FTPS a ${FTP_HOST}...`);
  try {
    await connectFtp();
    console.log('>> Conexión FTPS autenticada y segura.');

    if (process.argv.includes('--clean-db')) {
      console.log('>> [--clean-db] Limpiando archivos de datos previos en public_html/api/...');
      try {
        await client.ensureDir('/public_html/api');
        const apiItems = await client.list();
        for (const item of apiItems) {
          if (
            item.isFile &&
            (item.name.startsWith('data-') || item.name.endsWith('.json'))
          ) {
            await client.remove(item.name);
            console.log(`  [ELIMINADO] public_html/api/${item.name}`);
          }
        }
        try {
          await client.ensureDir('/public_html/api/tenants');
          await client.clearWorkingDir();
          console.log('  [LIMPIADO] public_html/api/tenants/');
        } catch {}
      } catch (cleanErr) {
        console.warn('  [AVISO] Limpieza de API:', cleanErr.message);
      }
    }

    console.log(`>> Iniciando sincronización de '${LOCAL_DIR}' hacia '${REMOTE_ROOT}/'...`);
    const startTime = Date.now();
    let uploadedCount = 0;
    let skippedCount = 0;
    let totalBytes = 0;

    const allFiles = getAllFiles(LOCAL_DIR);

    // Agrupar archivos por carpeta remota
    const dirMap = new Map();
    for (const file of allFiles) {
      const relDir = path.dirname(file.relPath).replace(/\\/g, '/');
      const remoteDir = relDir === '.' ? REMOTE_ROOT : `${REMOTE_ROOT}/${relDir}`;
      if (!dirMap.has(remoteDir)) dirMap.set(remoteDir, []);
      dirMap.get(remoteDir).push(file);
    }

    for (const [remoteDir, files] of dirMap.entries()) {
      const absoluteRemoteDir = '/' + remoteDir.replace(/^\/+/, '');
      if (client.closed) {
        await connectFtp();
      }
      await client.ensureDir(absoluteRemoteDir);

      const remoteList = await client.list();
      const remoteMap = new Map();
      for (const item of remoteList) {
        remoteMap.set(item.name, item);
      }

      for (const file of files) {
        const localStats = fs.statSync(file.fullPath);
        const localSize = localStats.size;

        // Proteger datos en vivo de DonWeb
        if (PROTECTED_FILES.has(file.name)) {
          const remoteItem = remoteMap.get(file.name);
          if (remoteItem && remoteItem.size > 0) {
            skippedCount++;
            continue;
          }
        }

        // Archivos que siempre se deben refrescar (incluyendo todos los chunks JS/CSS para evitar referencias obsoletas cuando cambia el hash de un chunk hijo del mismo tamaño en bytes)
        const isHtml = file.name.endsWith('.html');
        const isPhp = file.name.endsWith('.php');
        const isTxt = file.name.endsWith('.txt');
        const isJson = file.name.endsWith('.json');
        const isJs = file.name.endsWith('.js');
        const isCss = file.name.endsWith('.css');
        const alwaysUpload = isHtml || isPhp || isTxt || isJson || isJs || isCss;

        let skip = false;
        if (!alwaysUpload) {
          const remoteItem = remoteMap.get(file.name);
          if (remoteItem && remoteItem.size === localSize) {
            skip = true;
          }
        }

        if (skip) {
          skippedCount++;
          continue;
        }

        try {
          if (client.closed) {
            await connectFtp();
            await client.ensureDir(absoluteRemoteDir);
          }
          await client.uploadFrom(file.fullPath, file.name);
          uploadedCount++;
          totalBytes += localSize;
          console.log(`  [SUBIDO] ${remoteDir}/${file.name} (${localSize.toLocaleString()} bytes)`);
        } catch (err) {
          console.warn(`  [REINTENTO] Reconectando FTPS tras error en ${file.name}: ${err.message}`);
          try {
            client.close();
            await connectFtp();
            await client.ensureDir(absoluteRemoteDir);
            await client.uploadFrom(file.fullPath, file.name);
            uploadedCount++;
            totalBytes += localSize;
            console.log(`  [SUBIDO] ${remoteDir}/${file.name} (${localSize.toLocaleString()} bytes)`);
          } catch (retryErr) {
            console.error(`  [ERROR] Falló subida de ${file.name}:`, retryErr.message);
          }
        }
      }
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log('-'.repeat(60));
    console.log(`>> Despliegue finalizado en ${elapsed} segundos.`);
    console.log(`   Archivos subidos: ${uploadedCount} (${(totalBytes / (1024 * 1024)).toFixed(2)} MB)`);
    console.log(`   Archivos sin cambios omitidos: ${skippedCount}`);
    console.log('>> Sitio web activo en: https://agaesolutions.com');
    console.log('-'.repeat(60));
  } catch (err) {
    console.error('>> Error durante el despliegue FTPS:', err);
    process.exitCode = 1;
  } finally {
    client.close();
  }
}

deploy();
