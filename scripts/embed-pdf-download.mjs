import fs from 'node:fs';
import path from 'node:path';

const pdfPath = path.resolve('Propuesta_Comercial_SST_Agae_Solutions.pdf');
const b64 = fs.readFileSync(pdfPath).toString('base64');
const htmlPath = path.resolve('public', 'propuesta-comercial.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const newButton = `<button onclick="descargarPdfEmbebido()" class="btn-print" style="background: #2563eb;">
        📥 Descargar Archivo PDF
      </button>`;

const newScript = `
  <script>
    const PDF_BASE64 = "${b64}";
    function descargarPdfEmbebido() {
      try {
        const byteCharacters = atob(PDF_BASE64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = 'Propuesta_Comercial_SST_Agae_Solutions.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } catch (err) {
        window.open('Propuesta_Comercial_SST_Agae_Solutions.pdf', '_blank');
      }
    }
  </script>
`;

html = html.replace(/<a href="Propuesta_Comercial_SST_Agae_Solutions\.pdf"[\s\S]*?<\/a>/, newButton);
if (!html.includes('PDF_BASE64')) {
  html = html.replace('</body>', `${newScript}\n</body>`);
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('HTML actualizado con el botón de descarga directa embebido.');
