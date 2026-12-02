'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft, Loader2, Lock, AlertTriangle, LogOut, CreditCard, CheckCircle2 } from 'lucide-react';
import { AppProvider, useApp } from '@/lib/store';
import { AuthProvider, useAuth } from '@/lib/auth';
import {
  createWompiPaymentSession,
  openOfficialWompiWidget,
  confirmWompiPaymentOnServer
} from '@/lib/wompi-service';
import { LoginScreen } from '@/components/portal/LoginScreen';
import { SetPasswordScreen } from '@/components/portal/SetPasswordScreen';
import { ProfessionalDisclaimer } from '@/components/public/ProfessionalDisclaimer';
import { DemoBanner, DemoUpsellModal, PlanPreviewBanner } from '@/components/portal/DemoUpsell';
import { Navbar } from '@/components/layout/Navbar';
import { ClientEnvironmentBanner } from '@/components/portal/ClientEnvironmentBanner';
import { Sidebar } from '@/components/layout/Sidebar';
import { ExecutiveDashboard } from '@/components/dashboard/ExecutiveDashboard';
const AcpmEngine = dynamic(() => import('@/components/acpm/AcpmEngine').then(m => m.AcpmEngine));
const SmartAuditEngine = dynamic(() => import('@/components/audits/SmartAuditEngine').then(m => m.SmartAuditEngine));
const SstModule = dynamic(() => import('@/components/sst/SstModule').then(m => m.SstModule));
const EnvironmentalModule = dynamic(() => import('@/components/environmental/EnvironmentalModule').then(m => m.EnvironmentalModule));
const PesvModule = dynamic(() => import('@/components/pesv/PesvModule').then(m => m.PesvModule));
const IsoModule = dynamic(() => import('@/components/iso/IsoModule').then(m => m.IsoModule));
const PendingTasksEngine = dynamic(() => import('@/components/tasks/PendingTasksEngine').then(m => m.PendingTasksEngine));
const SharedAssetsEngine = dynamic(() => import('@/components/assets/SharedAssetsEngine').then(m => m.SharedAssetsEngine));
const WorkersMasterModule = dynamic(() => import('@/components/workers/WorkersMasterModule').then(m => m.WorkersMasterModule));
import { CompanyProfileModal } from '@/components/company/CompanyProfileModal';
import { ApplicabilityProfileView } from '@/components/characterization/ApplicabilityProfileView';
import { SmartCharacterizationWizard } from '@/components/characterization/SmartCharacterizationWizard';
import { LandingPage } from '@/components/public/LandingPage';
import { InteractiveDemoPreview } from '@/components/public/InteractiveDemoPreview';
import { CheckoutModal } from '@/components/public/CheckoutModal';
import { WelcomeEmailModal } from '@/components/public/WelcomeEmailModal';
import { PublicCoursePlayer } from '@/components/sst/training/PublicCoursePlayer';
import { ContextualAiAssistant } from '@/components/ai/ContextualAiAssistant';
import { CalendarAlertPopup } from '@/components/calendar/CalendarAlertPopup';
import { SuperAdminConsole } from '@/components/admin/SuperAdminConsole';
import { AppErrorBoundary } from '@/components/common/AppErrorBoundary';

// Reorganized & New Modules for Complete Navigation
const HazardsIdentificationModule = dynamic(() => import('@/components/sst/hazards/HazardsIdentificationModule').then(m => m.HazardsIdentificationModule));
const InspectionsMasterModule = dynamic(() => import('@/components/inspections/InspectionsMasterModule').then(m => m.InspectionsMasterModule));
const ReportsMasterModule = dynamic(() => import('@/components/reports/ReportsMasterModule').then(m => m.ReportsMasterModule));
const DocumentsMasterModule = dynamic(() => import('@/components/documents/DocumentsMasterModule').then(m => m.DocumentsMasterModule));
const TrainingModule = dynamic(() => import('@/components/sst/training/TrainingModule').then(m => m.TrainingModule));
const IndicatorsMasterModule = dynamic(() => import('@/components/indicators/IndicatorsMasterModule').then(m => m.IndicatorsMasterModule));
const ConfigurationModule = dynamic(() => import('@/components/settings/ConfigurationModule').then(m => m.ConfigurationModule));
const HelpSupportModule = dynamic(() => import('@/components/help/HelpSupportModule').then(m => m.HelpSupportModule));

function WorkspaceContent() {
  const { activeTab, setActiveTab, showNotification, notification } = useApp();
  const { isDemo } = useAuth();
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);

  // Enforcer Global de Modo Demostración (Solo Lectura)
  // En modo demo todos los botones fuera de la barra lateral izquierda están desactivados para mutaciones/creación/edición/configuración.
  useEffect(() => {
    if (!isDemo) return;

    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-demo-mode', 'true');
    }

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // 1. SIEMPRE PERMITIR navegación en la barra lateral izquierda (Sidebar):
      if (target.closest('aside') || target.closest('[data-sidebar="true"]')) {
        return;
      }

      // 2. Comprobar si se interactuó con un botón, enlace de acción o elemento interactivo:
      const interactiveEl = target.closest('button, [role="button"], input[type="submit"], input[type="button"], a');
      if (!interactiveEl) return;

      const text = (interactiveEl.textContent || '').trim().toLowerCase();
      const title = (interactiveEl.getAttribute('title') || '').toLowerCase();
      const ariaLabel = (interactiveEl.getAttribute('aria-label') || '').toLowerCase();
      const fullText = `${text} ${title} ${ariaLabel}`;

      // Acciones explícitamente permitidas porque son para MIRAR / NAVEGAR / CERRAR:
      const isAllowedToLook =
        fullText.includes('cerrar') ||
        fullText.includes('cancelar') ||
        fullText.includes('close') ||
        fullText.includes('imprimir') ||
        fullText.includes('descargar') ||
        fullText.includes('exportar') ||
        fullText.includes('ver ') ||
        fullText.includes('ver expediente') ||
        fullText.includes('expediente') ||
        fullText.includes('detalle') ||
        fullText.includes('ficha') ||
        fullText.includes('volver') ||
        fullText.includes('atrás') ||
        fullText.includes('siguiente') ||
        fullText.includes('anterior') ||
        fullText.includes('contacto') ||
        fullText.includes('solicitar') ||
        interactiveEl.getAttribute('role') === 'tab' ||
        interactiveEl.classList.contains('tab') ||
        interactiveEl.querySelector('.lucide-x') !== null ||
        interactiveEl.querySelector('.lucide-chevron-left') !== null ||
        interactiveEl.querySelector('.lucide-chevron-right') !== null ||
        interactiveEl.querySelector('.lucide-chevron-down') !== null ||
        interactiveEl.querySelector('.lucide-chevron-up') !== null;

      // Acciones que implican CREACIÓN, ADICIÓN, CAMBIOS, EDICIÓN, GUARDADO O CONFIGURACIÓN:
      const isMutationAction =
        fullText.includes('nuevo') ||
        fullText.includes('nueva') ||
        fullText.includes('crear') ||
        fullText.includes('registrar') ||
        fullText.includes('agregar') ||
        fullText.includes('adicionar') ||
        fullText.includes('digitar') ||
        fullText.includes('guardar') ||
        fullText.includes('actualizar') ||
        fullText.includes('editar') ||
        fullText.includes('eliminar') ||
        fullText.includes('borrar') ||
        fullText.includes('subir') ||
        fullText.includes('cargar masiva') ||
        fullText.includes('importar') ||
        fullText.includes('configurar') ||
        fullText.includes('modificar') ||
        fullText.includes('reiniciar') ||
        fullText.includes('ejecutar') ||
        fullText.includes('asignar') ||
        fullText.includes('save') ||
        fullText.includes('edit') ||
        fullText.includes('delete') ||
        fullText.includes('add') ||
        fullText.includes('new') ||
        interactiveEl.getAttribute('type') === 'submit';

      if (isMutationAction && !isAllowedToLook) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        showNotification(
          'Modo Demostración (Solo Lectura): Los botones de creación, edición y configuración están desactivados en modo demo. Puedes navegar y consultar todo el software desde la barra lateral izquierda.',
          'warning'
        );
      }
    };

    const handleGlobalSubmit = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      showNotification(
        'Modo Demostración (Solo Lectura): No está permitido enviar formularios ni guardar cambios en modo demo.',
        'warning'
      );
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.getAttribute('type') === 'search' ||
        target.getAttribute('placeholder')?.toLowerCase().includes('buscar') ||
        target.id?.toLowerCase().includes('search') ||
        target.getAttribute('aria-label')?.toLowerCase().includes('buscar')
      ) {
        return;
      }
      if (['INPUT', 'TEXTAREA'].includes(target.tagName) && !target.hasAttribute('readonly')) {
        if (['Tab', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('click', handleGlobalClick, true);
    window.addEventListener('submit', handleGlobalSubmit, true);
    window.addEventListener('keydown', handleGlobalKeyDown, true);

    return () => {
      if (typeof document !== 'undefined') {
        document.documentElement.removeAttribute('data-demo-mode');
      }
      window.removeEventListener('click', handleGlobalClick, true);
      window.removeEventListener('submit', handleGlobalSubmit, true);
      window.removeEventListener('keydown', handleGlobalKeyDown, true);
    };
  }, [isDemo, showNotification]);

  const tabKey = (activeTab || 'inicio').toLowerCase();

  const renderActiveView = () => {
    switch (tabKey) {
      // 1. Inicio - Dashboard Gerencial
      case 'inicio':
      case 'dashboard':
        return <ExecutiveDashboard onOpenCompanyModal={() => setIsCompanyModalOpen(true)} />;

      // 2. Mi Gestión
      case 'mi-gestion':
      case 'tasks':
      case 'gestion':
        return <PendingTasksEngine />;

      // 3. Trabajadores 360°
      case 'trabajadores':
      case 'workers':
        return <WorkersMasterModule />;

      // 4. Riesgos (Matriz GTC 45 & Controles)
      case 'riesgos':
      case 'hazards':
        return <HazardsIdentificationModule />;

      // 5. Inspecciones
      case 'inspecciones':
      case 'inspections':
        return <InspectionsMasterModule />;

      // 6. Reportes (QR & ATEL)
      case 'reportes':
      case 'reports':
        return <ReportsMasterModule />;

      // 7. Acciones (ACPM)
      case 'acpm':
      case 'acciones':
        return <AcpmEngine />;

      // 8. Documentos (Listado Maestro & Repositorio Evidencias)
      case 'documentos':
      case 'documents':
      case 'evidences':
        return <DocumentsMasterModule />;

      // 9. Activos
      case 'activos':
      case 'assets':
        return <SharedAssetsEngine />;

      // 10. Capacitación
      case 'capacitacion':
      case 'training':
        return <TrainingModule />;

      // 11. Indicadores (Batería Centralizada del SG-SST)
      case 'indicadores':
      case 'indicators':
        return <IndicatorsMasterModule />;

      // SISTEMAS DE GESTIÓN
      // SG-SST
      case 'sst':
        return <SstModule />;

      // Ambiental
      case 'ambiental':
      case 'environmental':
        return <EnvironmentalModule />;

      // PESV
      case 'pesv':
        return <PesvModule />;

      // Sistemas ISO
      case 'iso':
        return <IsoModule />;

      // PARTE INFERIOR
      // Configuración
      case 'configuracion':
      case 'configuration':
      case 'settings':
        return <ConfigurationModule />;

      // Ayuda
      case 'ayuda':
      case 'help':
        return <HelpSupportModule />;

      // Modales / sub-vistas heredadas
      case 'characterization':
        return <ApplicabilityProfileView />;

      case 'audits':
        return <SmartAuditEngine />;

      default:
        return <ExecutiveDashboard onOpenCompanyModal={() => setIsCompanyModalOpen(true)} />;
    }
  };

  return (
    <div
      data-demo-mode={isDemo ? 'true' : undefined}
      className="h-screen flex flex-col bg-[#f4f7fb] text-slate-800 overflow-hidden print:h-auto print:min-h-0 print:overflow-visible print:bg-white print:block"
    >
      <div className="print:hidden shrink-0">
        <DemoBanner />
      </div>

      {/* Top Navbar */}
      <div className="print:hidden shrink-0">
        <AppErrorBoundary fallbackTitle="Inconsistencia temporal en barra superior">
          <Navbar onOpenCompanyModal={() => setIsCompanyModalOpen(true)} />
        </AppErrorBoundary>
      </div>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden min-h-0 print:h-auto print:overflow-visible print:block">
        {/* Left Fixed Dark Sidebar */}
        <div className="print:hidden h-full shrink-0 flex flex-col bg-[#0b1724] border-r border-[#15273b] z-20">
          <Sidebar onOpenCompanyModal={() => setIsCompanyModalOpen(true)} />
        </div>

        {/* Dynamic Content Panel */}
        <main className="flex-1 h-full overflow-y-auto p-4 lg:p-7 pb-20 print:p-0 print:m-0 print:overflow-visible print:h-auto print:block min-h-0 bg-[#f4f7fb] print:bg-white">
          <div className="max-w-[1600px] mx-auto print:max-w-full">
            <div className="print:hidden">
              <PlanPreviewBanner />
              <ClientEnvironmentBanner />
            </div>
            <AppErrorBoundary
              key={activeTab}
              moduleName={activeTab}
              onReset={() => setActiveTab('dashboard')}
            >
              {renderActiveView()}
            </AppErrorBoundary>
            <div className="print:hidden">
              <ProfessionalDisclaimer variant="compact" className="mt-10 pt-4 border-t border-slate-200 text-slate-500" />
            </div>
          </div>
        </main>
      </div>

      {/* Company Profile Configuration Modal */}
      <CompanyProfileModal
        isOpen={isCompanyModalOpen}
        onClose={() => setIsCompanyModalOpen(false)}
      />

      {/* Global Contextual AI Assistant with 3-Option Rule */}
      <div className="print:hidden">
        <ContextualAiAssistant />
      </div>

      {/* Global Calendar & Meeting Alert Floating Popup (15-min notification window) */}
      <div className="print:hidden">
        <CalendarAlertPopup />
      </div>

      {/* Global Toast Notification (Rendered above all modals at z-[9999]) */}
      {notification && (
        <div
          className={`fixed bottom-6 right-6 z-[9999] flex items-center gap-3 px-4 py-3.5 rounded-xl border shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 print:hidden ${
            notification.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
              : notification.type === 'warning'
                ? 'bg-amber-950/95 border-amber-500/40 text-amber-100'
                : 'bg-sky-950/95 border-sky-500/40 text-sky-100'
          }`}
        >
          <CheckCircle2
            className={`w-5 h-5 shrink-0 ${
              notification.type === 'success'
                ? 'text-emerald-400'
                : notification.type === 'warning'
                  ? 'text-amber-400'
                  : 'text-sky-400'
            }`}
          />
          <span className="text-sm font-medium">{notification.message}</span>
        </div>
      )}
    </div>
  );
}

/** Portal Clientes: login first; demo users get a limited workspace. */
function ClientPortal() {
  const { status, blockedAccountInfo, logout, clearBlockedAccountInfo, user } = useAuth();
  const { setPortalView, showNotification } = useApp();
  const [payingWompiReactivation, setPayingWompiReactivation] = useState(false);

  if (status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="w-8 h-8 text-[#0e7c8f] animate-spin" />
      </div>
    );
  }
  if (status === 'anon') return <LoginScreen onBack={() => setPortalView('landing')} />;

  if (blockedAccountInfo) {
    const handleReactivateWithWompi = async () => {
      setPayingWompiReactivation(true);
      try {
        const nitClean = blockedAccountInfo.nit || user?.nit || user?.usuario || '901000000';
        const session = await createWompiPaymentSession({
          nit: nitClean,
          empresa: blockedAccountInfo.empresa || user?.empresa || 'Empresa Cliente',
          email: user?.email || 'facturacion@empresa.com',
          nombre: user?.nombre || 'Gerente General',
          telefono: '3000000000',
          montoCop: 142800,
          ciclo: 'MENSUAL',
          origen: 'CUENTA_BLOQUEADA'
        });

        if (session.tieneLlavesReales && session.modo !== 'SIMULADO' && session.publicKey) {
          const widgetRes = await openOfficialWompiWidget(session);
          if (!widgetRes.completed || widgetRes.status !== 'APPROVED') {
            setPayingWompiReactivation(false);
            return;
          }
          const confirmation = await confirmWompiPaymentOnServer({
            reference: session.reference,
            transactionId: widgetRes.transactionId,
            nit: nitClean,
            empresa: blockedAccountInfo.empresa,
            montoCop: session.amountCop,
            paymentMethod: widgetRes.paymentMethod,
            status: 'APPROVED'
          });
          // Solo se desbloquea si el servidor verificó el pago directamente con Wompi
          if (confirmation.cuentaActivadaYAlDia) {
            clearBlockedAccountInfo();
            showNotification(
              'Pago aprobado en línea con Wompi. Tu cuenta ha sido desbloqueada y reactivada automáticamente.',
              'success'
            );
          } else {
            showNotification(confirmation.mensaje, 'info');
          }
        } else {
          // Sin pasarela real configurada no hay cobro: la reactivación la hace el equipo AGAE
          showNotification(
            'El pago en línea no está habilitado en este momento. Comunícate con soporte@agaesolutions.com para reactivar tu cuenta.',
            'info'
          );
        }
      } catch (e) {
        console.warn('Error reactivando cuenta con Wompi:', e);
      } finally {
        setPayingWompiReactivation(false);
      }
    };

    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-slate-900 border-2 border-rose-500/50 rounded-3xl p-8 shadow-2xl space-y-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-extrabold uppercase tracking-widest">
              Acceso Restringido · AGAE SOLUTIONS
            </span>
            <h1 className="text-2xl font-black text-white">
              Cuenta Empresarial Bloqueada
            </h1>
            <p className="text-sm text-slate-300 font-semibold">
              {blockedAccountInfo.empresa}
              {blockedAccountInfo.nit ? ` · NIT ${blockedAccountInfo.nit}` : ''}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-left space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-300">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Motivo del Bloqueo Administrativo:</span>
            </div>
            <p className="text-sm font-semibold text-white leading-relaxed">
              {blockedAccountInfo.motivo || 'Suspensión temporal del servicio por Administración AGAE SOLUTIONS.'}
            </p>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Puedes realizar el pago de tu suscripción en línea a través de <strong>Wompi (PSE, Nequi, Bancolombia o Tarjetas)</strong> para desbloquear y reactivar tu plataforma de forma inmediata y automática, o comunicarte con administración.
          </p>

          <button
            type="button"
            disabled={payingWompiReactivation}
            onClick={handleReactivateWithWompi}
            className="w-full py-3.5 px-4 rounded-xl bg-[#00c389] hover:bg-[#00b07b] disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#00c389]/25 transition cursor-pointer"
          >
            {payingWompiReactivation ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Procesando Pago en Línea con Wompi...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Pagar en Línea con Wompi y Reactivar Cuenta Ahora</span>
              </>
            )}
          </button>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <a
              href={`https://wa.me/573000000000?text=${encodeURIComponent(
                `Hola AGAE SOLUTIONS, solicito apoyo para reactivar la cuenta bloqueada de la empresa ${blockedAccountInfo.empresa}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              Contactar Administración
            </a>
            <button
              type="button"
              onClick={async () => {
                await logout();
                setPortalView('landing');
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <WorkspaceContent />
      <DemoUpsellModal />
    </>
  );
}

function PortalRouter() {
  const { portalView, setPortalView } = useApp();
  const { logout } = useAuth();
  const [publicCourseCode, setPublicCourseCode] = useState<string | null>(null);
  const [passwordSetupToken, setPasswordSetupToken] = useState<string | null>(null);
  const [isSuperAdminView, setIsSuperAdminView] = useState<boolean>(false);

  useEffect(() => {
    // 1. Manejo inicial de URL (ej. ?establecer_clave=1&token=..., ?vista=wizard o ?aula=...)
    const params = new URLSearchParams(window.location.search);
    if (params.get('vista') === 'admin') {
      setIsSuperAdminView(true);
      return;
    }

    const tokenClave = params.get('token');
    if (params.get('establecer_clave') === '1' && tokenClave) {
      setPasswordSetupToken(tokenClave);
      return;
    }

    const aula = params.get('aula') || params.get('curso');
    if (aula) {
      setPublicCourseCode(aula);
      return;
    }

    const target = params.get('vista');
    if (target === 'wizard' || target === 'demo' || target === 'app') {
      setPortalView(target, false);
    } else {
      setPortalView('landing', false);
    }

    // 2. Soporte nativo y reactivo para los botones "Atrás" y "Adelante" del navegador
    const handlePopState = () => {
      const currentParams = new URLSearchParams(window.location.search);
      if (currentParams.get('vista') === 'admin') {
        setIsSuperAdminView(true);
        return;
      }
      setIsSuperAdminView(false);
      const currentAula = currentParams.get('aula') || currentParams.get('curso');
      if (currentAula) {
        setPublicCourseCode(currentAula);
        return;
      }
      setPublicCourseCode(null);

      const currentVista = currentParams.get('vista');
      if (currentVista === 'wizard' || currentVista === 'demo' || currentVista === 'app') {
        setPortalView(currentVista, false);
      } else {
        setPortalView('landing', false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setPortalView]);

  if (isSuperAdminView) {
    return (
      <SuperAdminConsole
        onBackToPortal={() => {
          setIsSuperAdminView(false);
          window.history.replaceState(null, '', '/');
          setPortalView('landing', false);
        }}
      />
    );
  }

  if (passwordSetupToken) {
    return (
      <SetPasswordScreen
        token={passwordSetupToken}
        onSuccessGoToLogin={async (username) => {
          try {
            if (username) {
              sessionStorage.setItem('agae_prefill_login_user', username);
            }
            sessionStorage.setItem('agae_password_just_set', '1');
          } catch {}
          await logout();
          setPasswordSetupToken(null);
          window.history.replaceState(null, '', '/?vista=app');
          setPortalView('app', false);
        }}
        onCancel={async () => {
          await logout();
          setPasswordSetupToken(null);
          window.history.replaceState(null, '', '/?vista=app');
          setPortalView('app', false);
        }}
      />
    );
  }

  if (publicCourseCode) {
    return (
      <PublicCoursePlayer
        courseCode={publicCourseCode}
        onClose={() => {
          setPublicCourseCode(null);
          window.history.replaceState(null, '', '/');
        }}
      />
    );
  }

  return (
    <>
      {portalView === 'landing' && <LandingPage />}

      {portalView === 'wizard' && (
        <div className="min-h-screen bg-[linear-gradient(180deg,#ffffff_0%,#f2faf5_45%,#ffffff_100%)] text-slate-800 flex flex-col font-sans">
          {/* Barra superior institucional fija para regresar a la página principal */}
          <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs px-4 sm:px-6 lg:px-8 py-3">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setPortalView('landing')}
                className="flex items-center gap-3 text-left group transition-all cursor-pointer"
                title="Volver a la página principal de AGAE SOLUTIONS"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-agae-light.png" alt="AGAE SOLUTIONS" className="h-10 sm:h-11 w-auto" />
                <span className="hidden sm:block h-8 w-px bg-slate-200" />
                <div className="hidden sm:flex flex-col">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Volver al Inicio</span>
                  <span className="text-xs font-black text-[#16245c] group-hover:text-emerald-700 transition-colors">AGAE SOLUTIONS</span>
                </div>
              </button>

              <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => setPortalView('landing')}
                  className="font-semibold text-slate-700 hover:text-emerald-700 hover:underline cursor-pointer"
                >
                  Inicio
                </button>
                <span>/</span>
                <span className="font-bold text-emerald-800">Solicitud de Cotización & Diagnóstico</span>
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Sin costo
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPortalView('landing')}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-all hover:-translate-x-0.5 shadow-2xs cursor-pointer"
                  title="Volver a la página principal"
                >
                  <ArrowLeft className="w-4 h-4 text-emerald-700 stroke-[2.5]" />
                  <span>Volver a la página principal</span>
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 p-3 sm:p-5 lg:p-8">
            <div className="max-w-7xl mx-auto">
              <SmartCharacterizationWizard
                onClose={() => setPortalView('landing')}
                onFinish={() => setPortalView('demo')}
              />
            </div>
          </main>
        </div>
      )}

      {portalView === 'demo' && <InteractiveDemoPreview />}

      {portalView === 'app' && <ClientPortal />}

      {/* Global Purchase & Credential Modals */}
      <CheckoutModal />
      <WelcomeEmailModal />
    </>
  );
}

export default function Page() {
  return (
    <AuthProvider>
      <AppProvider>
        <PortalRouter />
      </AppProvider>
    </AuthProvider>
  );
}
