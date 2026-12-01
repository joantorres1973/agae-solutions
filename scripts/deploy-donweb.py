"""
Script de despliegue directo a DonWeb (Ferozo) va FTPS seguro.
Sincroniza la carpeta local `out/` con `public_html/` en el servidor.
Uso: python scripts/deploy-donweb.py
"""

import os
import ssl
import sys
import ftplib
import time

# Forzar flush inmediato en logs
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)


FTP_HOST = os.environ.get("DONWEB_FTP_HOST", "c2622216.ferozo.com")
FTP_USER = os.environ.get("DONWEB_FTP_USER", "c2622216")
FTP_PASS = os.environ.get("DONWEB_FTP_PASS", "4R14n4j04nj31my*")
REMOTE_ROOT = "public_html"
LOCAL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "out"))

def get_ftps_client():
    context = ssl.create_default_context()
    context.check_hostname = False
    context.verify_mode = ssl.CERT_NONE
    
    ftps = ftplib.FTP_TLS(context=context, timeout=60)
    print(f">> Conectando con FTPS a {FTP_HOST}...")
    ftps.connect(FTP_HOST, 21)
    ftps.auth()
    ftps.login(user=FTP_USER, passwd=FTP_PASS)
    ftps.prot_p()
    ftps.voidcmd('TYPE I')
    print(">> Conexin FTPS autenticada y segura.")
    return ftps

def ensure_remote_dir(ftps, remote_dir):
    parts = remote_dir.replace("\\", "/").strip("/").split("/")
    current = ""
    for part in parts:
        current = f"{current}/{part}" if current else part
        try:
            ftps.cwd("/" + current)
        except ftplib.error_perm:
            try:
                ftps.mkd("/" + current)
                ftps.cwd("/" + current)
            except ftplib.error_perm:
                pass

def deploy():
    if not os.path.exists(LOCAL_DIR):
        print(f"Error: La carpeta de compilacin '{LOCAL_DIR}' no existe.")
        print("Ejecuta primero: npm run build")
        sys.exit(1)

    ftps = get_ftps_client()

    print(f">> Iniciando sincronizacin de '{LOCAL_DIR}' hacia '{REMOTE_ROOT}/'...")
    start_time = time.time()
    uploaded_count = 0
    skipped_count = 0
    total_bytes = 0

    for root, dirs, files in os.walk(LOCAL_DIR):
        rel_path = os.path.relpath(root, LOCAL_DIR)
        remote_path = REMOTE_ROOT if rel_path == "." else f"{REMOTE_ROOT}/{rel_path.replace(os.sep, '/')}"
        
        ensure_remote_dir(ftps, remote_path)
        ftps.cwd("/" + remote_path)

        for filename in files:
            local_filepath = os.path.join(root, filename)
            local_size = os.path.getsize(local_filepath)

            # NUNCA sobrescribir archivos de base de datos activa o configuración en producción
            if filename in ('data-inspecciones.php', 'data-reportes.php', 'data-encuestas.php', 'config-correo.php'):
                try:
                    remote_size = ftps.size(filename)
                    if remote_size is not None and remote_size > 0:
                        skipped_count += 1
                        continue
                except Exception:
                    pass

            # Archivos críticos (.html, .php, .txt) siempre se actualizan
            always_upload = filename.endswith(('.html', '.php', '.txt', '.json', '.js')) and not ('chunks' in remote_path and filename.endswith('.js'))
            
            skip = False
            if not always_upload:
                try:
                    remote_size = ftps.size(filename)
                    if remote_size == local_size:
                        skip = True
                except Exception:
                    pass

            if skip:
                skipped_count += 1
                continue

            with open(local_filepath, "rb") as f:
                ftps.storbinary(f"STOR {filename}", f)
            
            uploaded_count += 1
            total_bytes += local_size
            print(f"  [SUBIDO] {remote_path}/{filename} ({local_size:,} bytes)")

    elapsed = time.time() - start_time
    print("-" * 60)
    print(f">> Despliegue finalizado en {elapsed:.1f} segundos.")
    print(f"   Archivos subidos: {uploaded_count} ({total_bytes / (1024*1024):.2f} MB)")
    print(f"   Archivos sin cambios: {skipped_count}")
    print(">> Sitio web activo en: https://agaesolutions.com")
    print("-" * 60)

    ftps.quit()

if __name__ == "__main__":
    deploy()
