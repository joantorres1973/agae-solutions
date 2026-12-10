import type { Metadata } from 'next';
import { SstLandingPage } from '@/components/public/SstLandingPage';

/**
 * Landing de campaña (embudo de marketing): agaesolutions.com/consultores-sst/
 * Página cerrada a propósito: sin menú, sin botones a otras páginas ni demos. Su único objetivo es que el
 * visitante deje sus datos en el formulario, que llega a ventas@agaesolutions.com (public/contacto.php)
 * marcado como [PROSPECTO] o [SOPORTE TÉCNICO], con la campaña (UTM) de la que vino.
 */
export const metadata: Metadata = {
  title: 'Consultores expertos en SST — AGAE SOLUTIONS',
  description:
    'Tu empresa al día con todos los requisitos del SG-SST. Consultores expertos en Seguridad y Salud en el Trabajo y la plataforma AGAE Integral 360+. Habla con un asesor.',
  // Página de campaña: no se indexa para no competir con el sitio principal en buscadores
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SstLandingPage />;
}
