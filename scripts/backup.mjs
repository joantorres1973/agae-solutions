import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const backupsDir = path.join(rootDir, 'backups');

if (!fs.existsSync(backupsDir)) {
  fs.mkdirSync(backupsDir, { recursive: true });
}

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

const zipName = `backup-programa-${dateStr}.zip`;
const targetZip = path.join(backupsDir, zipName);
const latestZip = path.join(backupsDir, 'backup-programa-latest.zip');

const tempStaging = path.join(backupsDir, `.temp_staging_${dateStr}`);
if (fs.existsSync(tempStaging)) {
  fs.rmSync(tempStaging, { recursive: true, force: true });
}
fs.mkdirSync(tempStaging, { recursive: true });

const items = [
  'src',
  'public',
  'scripts',
  'package.json',
  'package-lock.json',
  'next.config.ts',
  'tsconfig.json',
  'eslint.config.mjs',
  'postcss.config.mjs',
  'AGENTS.md',
  'README.md',
  'CLAUDE.md',
  '.gitignore'
];

for (const item of items) {
  const srcPath = path.join(rootDir, item);
  const destPath = path.join(tempStaging, item);
  if (fs.existsSync(srcPath)) {
    fs.cpSync(srcPath, destPath, { recursive: true });
  }
}

// Create ZIP using tar
console.log(`Comprimiendo respaldo en ${targetZip}...`);
execSync(`tar -a -c -f "${targetZip}" -C "${tempStaging}" .`, { stdio: 'inherit' });

// Copy to latest
fs.copyFileSync(targetZip, latestZip);

// Cleanup staging
fs.rmSync(tempStaging, { recursive: true, force: true });

const stats = fs.statSync(targetZip);
console.log(`✓ Respaldo creado exitosamente: ${zipName} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
