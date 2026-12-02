'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  useAuth,
  saveProvisionedAccount,
  normalizeNitBase,
  checkLocalEmailConflict,
  verifyAccountAvailability
} from '@/lib/auth';
import { sendCredentialsByEmail } from '@/lib/auth-email-service';
import { loadDraft, saveDraft, archiveCompletedCompanyDraft, normalizeNitKey } from '@/lib/characterization-draft';
import { withDerivedValues } from '@/lib/applicability-engine';
import { DISCLAIMER_SHORT } from './ProfessionalDisclaimer';
import { ModuleType } from '@/types';
import { ActivationEmailData, CompanyCharacterization } from '@/types/characterization';
import {
  calculateQuotePricing,
  ServiceModality,
  ServiceOptionId,
  OUTSOURCED_SYSTEMS_RATES
} from '@/lib/pricing-calculator';
import {
  fetchWompiPublicConfig,
  createWompiPaymentSession,
  openOfficialWompiWidget,
  confirmWompiPaymentOnServer,
  WompiPublicConfig,
  WompiSignedSession
} from '@/lib/wompi-service';
import {
  X,
  ShieldCheck,
  CreditCard,
  Building,
  CheckCircle2,
  Lock,
  Sparkles,
  Zap,
  ArrowRight,
  HelpCircle,
  Clock,
  Layers,
  Check,
  Calendar,
  UserCheck,
  Briefcase,
  AlertTriangle,
  Smartphone,
  ExternalLink
} from 'lucide-react';

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutModalOpen,
    setIsCheckoutModalOpen,
    characterization,
    applicabilityProfile,
    organization,
    applyCharacterizationToPlatform,
    updateCharacterization,
    sendActivationEmail,
    quoteState,
    updateQuoteState
  } = useApp();
  const { user, logout } = useAuth();

  // Snapshot activo de la caracterización: Prioridad máxima al snapshot enviado por el wizard o borrador local
  const activeChar: CompanyCharacterization = useMemo(() => {
    try {
      const draft = loadDraft();
      if (draft?.characterization && draft.characterization.identification?.razonSocial) {
        return draft.characterization;
      }
    } catch { }
    if (quoteState?.characterizationSnapshot && quoteState.characterizationSnapshot.identification?.razonSocial) {
      return quoteState.characterizationSnapshot;
    }
    if (characterization?.identification?.razonSocial && !characterization.identification.razonSocial.includes('Logística & Manufactura Andina')) {
      return characterization;
    }
    return quoteState?.characterizationSnapshot || characterization;
  }, [quoteState?.characterizationSnapshot, characterization]);

  const [serviceModality, setServiceModality] = useState<ServiceModality>(() => {
    return quoteState?.serviceModality || 'SOFTWARE_TERCERIZACION';
  });

  const [billingCycle, setBillingCycle] = useState<'MENSUAL' | 'ANUAL'>(() => {
    return quoteState?.billingCycle || 'MENSUAL';
  });

  const [selectedModules, setSelectedModules] = useState<ModuleType[]>(() => {
    if (quoteState?.selectedModules && quoteState.selectedModules.length > 0) {
      return quoteState.selectedModules;
    }
    const recs = applicabilityProfile.evaluations
      .filter(e => e.tier === 'NECESARIO' || e.tier === 'RECOMENDADO')
      .map(e => e.module);
    return recs.length > 0 ? recs : ['SST'];
  });

  const [outsourcedSystems, setOutsourcedSystems] = useState<ServiceOptionId[]>(() => {
    return quoteState?.outsourcedSystems || ['SST'];
  });

  // Form states inicializados estrictamente con activeChar (sin heredar organization de otra empresa)
  const [formData, setFormData] = useState(() => ({
    companyName: activeChar.identification?.razonSocial || '',
    nit: activeChar.identification?.nit || '',
    contactName: activeChar.identification?.representanteLegal || '',
    email: activeChar.identification?.emailContacto || '',
    phone: activeChar.identification?.telefono || '',
    city: activeChar.identification?.ciudad || 'Bogotá D.C.',
    address: activeChar.sites?.[0]?.ubicacion || ''
  }));

  const [paymentMethod, setPaymentMethod] = useState<'WOMPI' | 'CREDIT_CARD' | 'PSE' | 'INVOICE'>('WOMPI');
  const [wompiSubMethod, setWompiSubMethod] = useState<'PSE' | 'NEQUI' | 'BANCOLOMBIA' | 'CARD' | 'DAVIPLATA'>('PSE');
  const [wompiConfig, setWompiConfig] = useState<WompiPublicConfig | null>(null);
  const [wompiSimSession, setWompiSimSession] = useState<WompiSignedSession | null>(null);
  const [wompiSimProcessing, setWompiSimProcessing] = useState(false);
  const [wompiPhoneInput, setWompiPhoneInput] = useState('');
  const [cardData, setCardData] = useState({
    number: '•••• •••• •••• 4242',
    name: 'CARLOS A MENDOZA',
    expiry: '12/28',
    cvv: '•••'
  });
  const [pseBank, setPseBank] = useState('BANCOLOMBIA');
  const [isProcessing, setIsProcessing] = useState(false);
  const [acceptsScope, setAcceptsScope] = useState(false);
  const [emailConflictError, setEmailConflictError] = useState<string | null>(null);

  // Cargar configuración pública de la pasarela Wompi al abrir el modal
  useEffect(() => {
    if (!isCheckoutModalOpen) return;
    setWompiSimSession(null);
    fetchWompiPublicConfig().then(cfg => {
      setWompiConfig(cfg);
    });
  }, [isCheckoutModalOpen]);

  // Validación en tiempo real de correo duplicado entre empresas distintas
  useEffect(() => {
    if (!isCheckoutModalOpen) return;
    const emailRaw = formData.email.trim();
    const nitRaw = formData.nit.trim();
    const companyNameRaw = formData.companyName.trim();

    if (!emailRaw || !emailRaw.includes('@')) {
      setEmailConflictError(null);
      return;
    }

    const localCheck = checkLocalEmailConflict(emailRaw, nitRaw, companyNameRaw);
    if (localCheck) {
      setEmailConflictError(localCheck);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      const check = await verifyAccountAvailability(emailRaw, nitRaw, companyNameRaw);
      if (!cancelled) {
        if (!check.available) {
          setEmailConflictError(
            check.error || 'Correo utilizado por otro usuario: Este correo ya está registrado para otra empresa.'
          );
        } else {
          setEmailConflictError(null);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isCheckoutModalOpen, formData.email, formData.nit, formData.companyName]);

  // Sync with current active characterization and quote state whenever modal is opened
  useEffect(() => {
    if (isCheckoutModalOpen) {
      const char = activeChar;
      setFormData({
        companyName: char.identification?.razonSocial || '',
        nit: char.identification?.nit || '',
        contactName: char.identification?.representanteLegal || '',
        email: char.identification?.emailContacto || '',
        phone: char.identification?.telefono || '',
        city: char.identification?.ciudad || 'Bogotá D.C.',
        address: char.sites?.[0]?.ubicacion || ''
      });

      if (quoteState?.serviceModality) {
        setServiceModality(quoteState.serviceModality);
      }
      if (quoteState?.billingCycle) {
        setBillingCycle(quoteState.billingCycle);
      }
      if (quoteState?.selectedModules && quoteState.selectedModules.length > 0) {
        setSelectedModules(quoteState.selectedModules);
      }
      if (quoteState?.outsourcedSystems && quoteState.outsourcedSystems.length > 0) {
        setOutsourcedSystems(quoteState.outsourcedSystems);
      }
    }
  }, [isCheckoutModalOpen, activeChar, quoteState]);

  // Price calculations using the universal pricing engine with actual characterized values
  const pricing = useMemo(() => {
    const workers = Number(activeChar.size?.totalTrabajadores) || 10;
    const riskClass = Number(activeChar.sst?.claseRiesgoArl) || 1;
    return calculateQuotePricing({
      workers,
      riskClass,
      serviceModality,
      selectedModules,
      outsourcedSystems,
      billingCycle
    });
  }, [
    activeChar,
    serviceModality,
    selectedModules,
    outsourcedSystems,
    billingCycle
  ]);

  if (!isCheckoutModalOpen) return null;

  const toggleModule = (mod: ModuleType) => {
    setSelectedModules(prev => {
      const next = prev.includes(mod)
        ? prev.length > 1 ? prev.filter(m => m !== mod) : prev // keep at least 1
        : [...prev, mod];
      updateQuoteState({ selectedModules: next });
      return next;
    });
  };

  const toggleOutsourcedSystem = (sys: ServiceOptionId) => {
    if (sys === 'SST') return; // SG-SST siempre está incluido en tercerización base
    setOutsourcedSystems(prev => {
      const next = prev.includes(sys)
        ? prev.filter(s => s !== sys)
        : [...prev, sys];
      updateQuoteState({ outsourcedSystems: next });
      return next;
    });
  };

  const handleModalityChange = (modality: ServiceModality) => {
    setServiceModality(modality);
    updateQuoteState({ serviceModality: modality });
  };

  const handleBillingCycleChange = (cycle: 'MENSUAL' | 'ANUAL') => {
    setBillingCycle(cycle);
    updateQuoteState({ billingCycle: cycle });
  };

  const completeAccountProvisioningAfterPayment = async (wompiRef?: string, wompiTxId?: string) => {
    const cleanNit = normalizeNitBase(formData.nit) || '901234567';
    if (user && normalizeNitKey(user.nit || user.usuario) !== normalizeNitKey(cleanNit)) {
      await logout();
    }

    // Confirmar el pago en el servidor para que la empresa quede inmediatamente AL_DIA y sin bloqueos
    if (paymentMethod !== 'INVOICE') {
      await confirmWompiPaymentOnServer({
        reference: wompiRef || `AGAE-${cleanNit}-${Date.now()}`,
        transactionId: wompiTxId || `WOMPI-${Date.now()}`,
        nit: cleanNit,
        empresa: formData.companyName,
        email: formData.email.trim(),
        montoCop: pricing.totalWithIva,
        paymentMethod: paymentMethod === 'WOMPI' ? `WOMPI_${wompiSubMethod}` : paymentMethod,
        status: 'APPROVED'
      });
    }

    const slug =
      (formData.companyName || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 15) || 'miempresa';

    const randomPasswordCode = Math.floor(1000 + Math.random() * 9000);
    const randomTokenCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    const planTitle =
      serviceModality === 'SOFTWARE_TERCERIZACION'
        ? `Plan Integral Software + Tercerización HSEQ (${pricing.hours}h/mes)`
        : selectedModules.length >= 4
          ? 'Plan Empresarial Full Suite SaaS'
          : 'Plan Especializado a Medida SaaS';

    const emailData: ActivationEmailData = {
      companyName: formData.companyName,
      nit: formData.nit,
      contactName: formData.contactName,
      email: formData.email.trim(),
      planName: planTitle,
      billingCycle: billingCycle,
      totalCop: pricing.totalWithIva,
      assignedSubdomain: `https://${slug}.agaesolutions.com`,
      accessUsername: `admin.${cleanNit}`,
      temporaryPassword: `Agae${new Date().getFullYear()}*${randomPasswordCode}`,
      activationToken: wompiRef || `AGAE-ACT-${new Date().getFullYear()}-${randomTokenCode}`,
      activeModules: selectedModules,
      sentAt: new Date().toISOString()
    };

    saveProvisionedAccount({
      usuario: emailData.accessUsername,
      email: emailData.email,
      clave: emailData.temporaryPassword,
      nombre: formData.contactName || 'Gerente General',
      empresa: formData.companyName || 'Empresa Cliente',
      cargo: 'Gerente General / Administrador',
      rol: 'cliente',
      nit: cleanNit
    });

    if (emailData.email && emailData.email.includes('@')) {
      sendCredentialsByEmail({
        toEmail: emailData.email,
        recipientName: formData.contactName || 'Gerente General',
        companyName: formData.companyName || 'Empresa Cliente',
        nit: cleanNit,
        username: emailData.accessUsername,
        temporaryPassword: emailData.temporaryPassword,
        jobTitle: 'Gerente General / Administrador',
        role: 'Administrador Principal de Empresa',
        modules: selectedModules
      }).catch(err => console.warn('Envío de credenciales en Checkout:', err));
    }

    const finalChar: CompanyCharacterization = withDerivedValues({
      ...activeChar,
      identification: {
        ...activeChar.identification,
        razonSocial: formData.companyName,
        nit: formData.nit,
        representanteLegal: formData.contactName,
        emailContacto: formData.email.trim(),
        telefono: formData.phone,
        ciudad: formData.city
      }
    });

    archiveCompletedCompanyDraft(finalChar);
    updateCharacterization(finalChar);
    applyCharacterizationToPlatform(emailData.activeModules, finalChar);
    setIsProcessing(false);
    setWompiSimProcessing(false);
    setWompiSimSession(null);
    setIsCheckoutModalOpen(false);
    sendActivationEmail(emailData);
  };

  const handleSubmitPurchase = async (e: React.FormEvent) => {
    e.preventDefault();

    const emailTrimmed = formData.email.trim();
    const nitTrimmed = formData.nit.trim();
    const companyTrimmed = formData.companyName.trim();

    if (emailConflictError) {
      return;
    }

    setIsProcessing(true);

    const availability = await verifyAccountAvailability(emailTrimmed, nitTrimmed, companyTrimmed);
    if (!availability.available) {
      setIsProcessing(false);
      setEmailConflictError(
        availability.error ||
          'Correo utilizado por otro usuario: Este correo ya está registrado para otra empresa.'
      );
      return;
    }

    // Si el cliente seleccionó pago en línea por Pasarela Wompi
    if (paymentMethod === 'WOMPI') {
      try {
        const session = await createWompiPaymentSession({
          nit: nitTrimmed,
          empresa: companyTrimmed,
          email: emailTrimmed,
          nombre: formData.contactName.trim() || 'Gerente General',
          telefono: formData.phone.trim() || wompiPhoneInput.trim() || '3000000000',
          ciudad: formData.city.trim() || 'Bogotá D.C.',
          montoCop: pricing.totalWithIva,
          ciclo: billingCycle,
          modalidad: serviceModality,
          modulos: selectedModules,
          // El servidor recalcula el precio con estos datos (no confía en montoCop)
          trabajadores: pricing.workers,
          claseRiesgo: pricing.riskClass,
          sistemasTercerizados: outsourcedSystems,
          origen: 'CHECKOUT'
        });

        // Si las llaves reales de Wompi ya fueron configuradas en el servidor (SANDBOX o PRODUCCION),
        // abrir el Widget oficial de Wompi con firma SHA-256 de integridad
        if (session.tieneLlavesReales && session.modo !== 'SIMULADO' && session.publicKey) {
          try {
            const widgetResult = await openOfficialWompiWidget(session);
            if (!widgetResult.completed || widgetResult.status === 'CANCELLED') {
              setIsProcessing(false);
              return;
            }
            if (widgetResult.status === 'APPROVED') {
              await completeAccountProvisioningAfterPayment(session.reference, widgetResult.transactionId);
              return;
            } else {
              setIsProcessing(false);
              alert(
                `La transacción en Wompi finalizó con estado: ${widgetResult.status}. Por favor verifica tu medio de pago e intenta nuevamente.`
              );
              return;
            }
          } catch {
            // Si el navegador bloquea el script emergente, abrir el Web Checkout de Wompi o el visor integrado
            setWompiSimSession(session);
            setIsProcessing(false);
            return;
          }
        }

        // Modo pre-activación / simulado interactivo de Wompi (mientras se cargan las llaves productivas)
        setWompiSimSession(session);
        setIsProcessing(false);
        return;
      } catch (err) {
        console.warn('Error iniciando sesión Wompi:', err);
      }
    }

    setTimeout(async () => {
      await completeAccountProvisioningAfterPayment();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-white backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-50 border border-emerald-200 rounded-2xl shadow-2xl shadow-slate-900/5 flex flex-col max-h-[92vh] overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-emerald-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-600 to-green-700 flex items-center justify-center text-white font-bold shadow-lg shadow-emerald-500/30">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  Contratación & Habilitación Inmediata de AGAE
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Activación Inmediata
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Tu plataforma se autoconfigurará con los datos de tu caracterización. Recibirás las credenciales en tu correo.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCheckoutModalOpen(false)}
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSubmitPurchase} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Order Summary, Modality & Modules */}
            <div className="lg:col-span-7 space-y-5">
              {/* Modalidad de Contratación (Solo Software vs Software + Tercerización) */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs">
                    Modalidad de Servicio Contratada
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Definida en tu cotización
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleModalityChange('SOLO_SOFTWARE')}
                    className={`py-2.5 px-3 rounded-xl font-bold text-xs flex flex-col items-start border transition-all text-left cursor-pointer ${serviceModality === 'SOLO_SOFTWARE'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-black text-xs">Solo Software (SaaS)</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500 mt-0.5">
                      Desde ${pricing.softwareBasePerModule.toLocaleString('es-CO')} COP/mes por módulo
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModalityChange('SOFTWARE_TERCERIZACION')}
                    className={`py-2.5 px-3 rounded-xl font-bold text-xs flex flex-col items-start border transition-all text-left relative cursor-pointer ${serviceModality === 'SOFTWARE_TERCERIZACION'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                  >
                    <span className="absolute -top-2 right-2 px-1.5 py-0.2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[9px] font-black rounded-full uppercase">
                      Recomendado
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-black text-xs">Software + Tercerización</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500 mt-0.5">
                      {pricing.hours}h visitas ({pricing.visitsLabel}) + Software $0
                    </span>
                  </button>
                </div>
              </div>

              {/* Billing Cycle Switcher */}
              <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs">
                <span className="font-bold text-slate-700 block mb-2 text-xs">
                  Periodicidad de Facturación
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleBillingCycleChange('MENSUAL')}
                    className={`py-2 px-3 rounded-lg font-bold text-xs flex flex-col items-center justify-center border transition-all cursor-pointer ${billingCycle === 'MENSUAL'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-500 shadow-sm'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                  >
                    <span>Pago Mensual</span>
                    <span className="text-[10px] font-normal text-slate-500">Sin compromiso de permanencia</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBillingCycleChange('ANUAL')}
                    className={`py-2 px-3 rounded-lg font-bold text-xs flex flex-col items-center justify-center border transition-all relative cursor-pointer ${billingCycle === 'ANUAL'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-500 shadow-sm'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                  >
                    <span className="absolute -top-2 right-2 px-1.5 py-0.2 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-[9px] font-black rounded-full uppercase">
                      Ahorra 20%
                    </span>
                    <span>Pago Anual Anticipado</span>
                    <span className="text-[10px] font-normal text-emerald-700">2 meses gratis incluidos</span>
                  </button>
                </div>
              </div>

              {/* Scope & Details based on Service Modality */}
              {serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                /* Alcance de Tercerización Presencial */
                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50/70 via-teal-50/40 to-white border border-emerald-200 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                    <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-emerald-700" />
                      <span>Acompañamiento Técnico Presencial HSEQ</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      {pricing.tierName}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>{pricing.hours} Horas presenciales de visitas al mes</strong> en sede ({pricing.visitsLabel}) dirigidas por un especialista en SST con licencia vigente.
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Software Cloud AGAE 100% Bonificado e Incluido ($0 COP/mes):</strong> Plataforma web multi-usuario para toda la empresa sin costo extra.
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>0% Pasivo Laboral:</strong> Contratación directa bajo modalidad de prestación de servicios profesionales independientes.
                      </span>
                    </div>
                  </div>

                  {/* Selector de Sistemas Tercerizados */}
                  <div className="pt-2 border-t border-emerald-200/70 space-y-2">
                    <span className="text-[11px] font-bold text-slate-800 block">
                      Sistemas a Acompañar / Tercerizar:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { id: 'SST' as ServiceOptionId, label: 'SG-SST (Seguridad y Salud)', tag: 'Incluido en base', required: true },
                        { id: 'PESV' as ServiceOptionId, label: 'Seguridad Vial (PESV)', tag: '+ $320.000 COP/mes', required: false },
                        { id: 'AMBIENTAL' as ServiceOptionId, label: 'Gestión Ambiental & PGIRS', tag: '+ $300.000 COP/mes', required: false },
                        { id: 'ISO' as ServiceOptionId, label: 'Acompañamiento Normas ISO', tag: '+ $420.000 COP/mes', required: false }
                      ].map(sys => {
                        const isChecked = outsourcedSystems.includes(sys.id);
                        return (
                          <label
                            key={sys.id}
                            className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${isChecked
                                ? 'bg-white border-emerald-500 shadow-2xs font-semibold text-emerald-950'
                                : 'bg-white/60 border-slate-200 text-slate-600 hover:bg-white'
                              }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={sys.required}
                                onChange={() => toggleOutsourcedSystem(sys.id)}
                                className="rounded text-emerald-600 cursor-pointer"
                              />
                              <span className="text-[11px]">{sys.label}</span>
                            </div>
                            <span className="text-[9px] font-bold text-slate-500">{sys.tag}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                /* Modules Selector para Solo Software */
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-700 text-xs">
                      Módulos a Activar en la Plataforma
                    </span>
                    <span className="text-[10px] text-emerald-700 font-semibold">
                      Tarifa {pricing.sizeCategory}: ${pricing.softwareBasePerModule.toLocaleString('es-CO')} COP/módulo
                    </span>
                  </div>

                  <div className="space-y-2">
                    {applicabilityProfile.evaluations.map(mod => {
                      const isSelected = selectedModules.includes(mod.module);
                      const isHuella = mod.module === 'HUELLA_CARBONO';
                      const huellaIncluded = isHuella && pricing.huellaCarbono.incluidaSinCosto;

                      return (
                        <div
                          key={mod.module}
                          onClick={() => toggleModule(mod.module)}
                          className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${isSelected
                              ? 'bg-emerald-50 border-emerald-200'
                              : 'bg-white border-slate-200 opacity-60 hover:opacity-90'
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isSelected
                                  ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                  : 'border-slate-300 bg-slate-50 text-transparent'
                                }`}
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-xs">{mod.moduleName}</span>
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                                  {mod.tier}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 line-clamp-1">
                                {mod.legalBasis}
                              </span>
                            </div>
                          </div>

                          <div className="text-right font-mono">
                            {huellaIncluded ? (
                              <span className="text-emerald-700 font-bold text-xs block">
                                Incluida ($0)
                              </span>
                            ) : (
                              <>
                                <span className="text-emerald-700 font-bold text-xs block">
                                  ${(isHuella ? pricing.huellaCarbono.costoMes : pricing.softwareBasePerModule).toLocaleString('es-CO')}
                                </span>
                                <span className="text-[9px] text-slate-500">COP/mes</span>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Company & Billing Info */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 shadow-2xs">
                <span className="font-bold text-slate-900 text-xs block border-b border-slate-200 pb-2">
                  Datos de Facturación & Destino de Credenciales
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-500 block text-[10px] mb-1">Razón Social *</label>
                    <input
                      type="text"
                      required
                      value={formData.companyName}
                      onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 font-medium focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-500 block text-[10px] mb-1">NIT / Identificación Tributaria *</label>
                    <input
                      type="text"
                      required
                      value={formData.nit}
                      onChange={e => setFormData({ ...formData, nit: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-700 font-semibold block text-[10px] mb-1">
                      Nombre del Gerente General / Representante Legal *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Juan Carlos Silva Rincón"
                      value={formData.contactName}
                      onChange={e => setFormData({ ...formData, contactName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-emerald-700 font-bold block text-[10px] mb-1">
                      Correo Electrónico Registrado en la Compra (Recibirá las Credenciales) *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="Ej. gerencia@miempresa.com"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      className={`w-full rounded-lg p-2 font-medium focus:outline-none ${
                        emailConflictError
                          ? 'bg-red-50 border-2 border-red-500 text-red-900 focus:border-red-600'
                          : 'bg-emerald-50 border border-emerald-500 text-emerald-800 focus:border-emerald-400'
                      }`}
                    />
                    {emailConflictError && (
                      <div className="mt-1.5 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-2 text-[11px] font-bold text-red-700">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{emailConflictError}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-slate-500 block text-[10px] mb-1">Teléfono Móvil / Fijo</label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-500 block text-[10px] mb-1">Ciudad Principal</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Payment & Price Summary */}
            <div className="lg:col-span-5 space-y-5">
              {/* Payment Method Selector */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold text-slate-900 text-xs">
                    Pasarela de Pago Seguro en Línea
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#00c389]/15 text-[#007a56] border border-[#00c389]/30">
                    Wompi · Bancolombia
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('WOMPI')}
                    className={`p-2.5 rounded-xl border text-left font-bold text-[11px] transition-all flex items-center gap-2.5 cursor-pointer ${
                      paymentMethod === 'WOMPI'
                        ? 'bg-[#00c389]/10 text-slate-900 border-[#00c389] ring-2 ring-[#00c389]/25 shadow-2xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#00c389] text-slate-950 font-black flex items-center justify-center shrink-0 text-xs">
                      W
                    </div>
                    <div>
                      <span className="block font-black text-slate-900 leading-tight">Wompi en Línea</span>
                      <span className="text-[9px] text-slate-500 font-medium block">PSE, Nequi, Tarjetas, QR</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('INVOICE')}
                    className={`p-2.5 rounded-xl border text-left font-bold text-[11px] transition-all flex items-center gap-2.5 cursor-pointer ${
                      paymentMethod === 'INVOICE'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-500 ring-2 ring-emerald-500/20 shadow-2xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <span className="block font-black text-slate-900 leading-tight">Factura Corporativa</span>
                      <span className="text-[9px] text-slate-500 font-medium block">Plazo 5 días hábiles</span>
                    </div>
                  </button>
                </div>

                {paymentMethod === 'WOMPI' && (
                  <div className="p-3 rounded-xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white space-y-3 border border-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[#00c389] text-slate-950 font-black text-[10px]">
                          wompi
                        </span>
                        <span className="text-[11px] font-bold text-slate-200">
                          Pasarela Oficial Grupo Bancolombia
                        </span>
                      </div>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/10 text-emerald-300 font-semibold">
                        {wompiConfig?.tieneLlavesReales
                          ? wompiConfig.modo === 'PRODUCCION'
                            ? '● Producción Activa'
                            : '● Sandbox Wompi'
                          : '● Lista para Pago en Línea'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] text-slate-400 font-semibold block">
                        Selecciona tu medio de pago preferido en Wompi:
                      </span>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[
                          { id: 'PSE', label: 'PSE', sub: 'Bancos' },
                          { id: 'BANCOLOMBIA', label: 'Bancolombia', sub: 'Botón/QR' },
                          { id: 'NEQUI', label: 'Nequi', sub: 'Celular' },
                          { id: 'CARD', label: 'Tarjeta', sub: 'Créd/Déb' },
                          { id: 'DAVIPLATA', label: 'Daviplata', sub: 'Billetera' }
                        ].map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setWompiSubMethod(item.id as any)}
                            className={`p-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                              wompiSubMethod === item.id
                                ? 'bg-[#00c389]/20 border-[#00c389] text-white font-black'
                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            <span className="text-[10px] font-bold block truncate">{item.label}</span>
                            <span className="text-[8px] text-slate-400 block truncate">{item.sub}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {wompiSubMethod === 'PSE' && (
                      <div className="space-y-1.5 pt-1 text-[11px]">
                        <label className="text-slate-300 text-[10px] block font-semibold">
                          Entidad Financiera PSE (Persona Natural o Jurídica):
                        </label>
                        <select
                          value={pseBank}
                          onChange={e => setPseBank(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-white text-xs focus:border-[#00c389] focus:outline-none"
                        >
                          <option value="BANCOLOMBIA">Bancolombia</option>
                          <option value="DAVIVIENDA">Banco Davivienda</option>
                          <option value="BANCO_BOGOTA">Banco de Bogotá</option>
                          <option value="BBVA">BBVA Colombia</option>
                          <option value="OCCIDENTE">Banco de Occidente</option>
                          <option value="AV_VILLAS">Banco AV Villas</option>
                          <option value="CAJA_SOCIAL">Banco Caja Social</option>
                          <option value="SCOTIABANK">Scotiabank Colpatria</option>
                          <option value="ITAÚ">Banco Itaú</option>
                          <option value="AGRARIO">Banco Agrario de Colombia</option>
                          <option value="NEQUI">Nequi (PSE)</option>
                          <option value="DAVIPLATA">Daviplata (PSE)</option>
                          <option value="LULO">Lulo Bank</option>
                          <option value="NU">Nu Colombia</option>
                        </select>
                      </div>
                    )}

                    {(wompiSubMethod === 'NEQUI' || wompiSubMethod === 'DAVIPLATA') && (
                      <div className="space-y-1.5 pt-1 text-[11px]">
                        <label className="text-slate-300 text-[10px] block font-semibold">
                          Número Celular {wompiSubMethod === 'NEQUI' ? 'Nequi' : 'Daviplata'} para Notificación Push:
                        </label>
                        <input
                          type="tel"
                          placeholder="Ej. 300 123 4567"
                          value={wompiPhoneInput || formData.phone}
                          onChange={e => setWompiPhoneInput(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-white text-xs font-mono focus:border-[#00c389] focus:outline-none"
                        />
                      </div>
                    )}

                    {wompiSubMethod === 'CARD' && (
                      <div className="space-y-2 pt-1 text-[11px]">
                        <div>
                          <label className="text-slate-300 text-[10px] block mb-1">Número de Tarjeta (Visa / Mastercard / Amex)</label>
                          <input
                            type="text"
                            value={cardData.number}
                            onChange={e => setCardData({ ...cardData, number: e.target.value })}
                            className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-white font-mono text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-slate-300 text-[10px] block mb-1">Vencimiento (MM/AA)</label>
                            <input
                              type="text"
                              value={cardData.expiry}
                              onChange={e => setCardData({ ...cardData, expiry: e.target.value })}
                              className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-white font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-slate-300 text-[10px] block mb-1">CVC / CVV</label>
                            <input
                              type="text"
                              value={cardData.cvv}
                              onChange={e => setCardData({ ...cardData, cvv: e.target.value })}
                              className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-white font-mono text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {wompiSubMethod === 'BANCOLOMBIA' && (
                      <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-[10px] text-slate-300">
                        Pago inmediato mediante <strong>Botón Bancolombia</strong> o <strong>Transferencia QR Bancolombia</strong> con confirmación automática en línea.
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[10px] text-slate-400">
                      <span>Firma SHA-256 de Integridad Activa</span>
                      <span className="text-[#00c389] font-bold">Activación inmediata AL DÍA</span>
                    </div>
                  </div>
                )}

                {paymentMethod === 'INVOICE' && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-slate-700 space-y-1.5">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Facturación Electrónica DIAN (Plazo Máximo 5 Días Hábiles)</span>
                    </p>
                    <p className="text-slate-600 text-[10px] leading-relaxed">
                      Habilitamos la suite de inmediato y enviamos factura electrónica a <strong>{formData.email || 'tu correo'}</strong>. Recuerda que cuentas con <strong>5 días hábiles</strong> para registrar el pago por Wompi o transferencia antes de que opere la suspensión automática por mora.
                    </p>
                  </div>
                )}
              </div>

              {/* Order Price Breakdown */}
              <div className="p-4 rounded-xl bg-gradient-to-b from-white to-slate-50 border border-emerald-200 space-y-3 shadow-2xs">
                <span className="font-bold text-slate-900 text-xs block border-b border-slate-200 pb-2">
                  Resumen de la Inversión (Parámetros de Cotización)
                </span>

                <div className="space-y-2 text-xs">
                  {serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>Acompañamiento Presencial ({pricing.hours}h × ${pricing.hourlyRate.toLocaleString('es-CO')}/h):</span>
                        <span className="font-mono text-slate-900 font-semibold">
                          ${pricing.outsourcingHoursCost.toLocaleString('es-CO')} COP/mes
                        </span>
                      </div>

                      <div className="flex justify-between text-emerald-700 font-medium">
                        <span>Software Cloud AGAE Integral 360+:</span>
                        <span className="font-mono font-bold">100% Bonificado ($0)</span>
                      </div>

                      {pricing.extraOutsourcingCost > 0 && (
                        <div className="pt-1 border-t border-slate-100 space-y-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                            Sistemas adicionales tercerizados:
                          </span>
                          {pricing.extraOutsourcingBreakdown.map(item => (
                            <div key={item.id} className="flex justify-between text-slate-600 text-[11px]">
                              <span>• {item.system}:</span>
                              <span className="font-mono text-slate-800">+${item.costCop.toLocaleString('es-CO')} COP</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>Módulos ({pricing.modulesCount}) · {pricing.sizeCategory}:</span>
                        <span className="font-mono text-slate-900 font-semibold">
                          ${pricing.softwareSubtotal.toLocaleString('es-CO')} COP/mes
                        </span>
                      </div>

                      <div className="flex justify-between text-slate-500">
                        <span>Huella de carbono:</span>
                        <span className="font-mono text-slate-800">
                          {pricing.huellaCarbono.incluidaSinCosto
                            ? 'Incluida sin costo'
                            : pricing.huellaCarbono.habilitada
                              ? `$${pricing.huellaCarbono.costoMes.toLocaleString('es-CO')} COP/mes`
                              : 'No incluida'}
                        </span>
                      </div>

                      <div className="flex justify-between text-emerald-700">
                        <span>Descuento Multimódulo ({pricing.multiModuleDiscountPercent}%):</span>
                        <span className="font-mono font-semibold">
                          {pricing.multiModuleDiscountPercent > 0
                            ? `-$${pricing.multiModuleDiscountCop.toLocaleString('es-CO')} COP`
                            : '$0 COP (Aplica desde 2 módulos)'}
                        </span>
                      </div>
                    </>
                  )}

                  {billingCycle === 'ANUAL' && (
                    <div className="flex justify-between text-teal-700 font-semibold pt-1 border-t border-slate-100">
                      <span>Descuento Pago Anual Anticipado (20%):</span>
                      <span className="font-mono">
                        -${pricing.annualDiscountCop.toLocaleString('es-CO')} COP
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-500">
                    <span>Configuración & Adaptación Inicial:</span>
                    <span className="font-mono text-emerald-700 font-bold">GRATIS ($0)</span>
                  </div>

                  <div className="flex justify-between text-slate-700 font-semibold pt-1 border-t border-slate-200">
                    <span>Subtotal Facturable {billingCycle === 'ANUAL' ? 'Anual' : 'Mensual'}:</span>
                    <span className="font-mono text-slate-900 font-bold">
                      ${pricing.netForCycle.toLocaleString('es-CO')} COP
                    </span>
                  </div>

                  <div className="flex justify-between text-slate-500 text-[11px]">
                    <span>IVA Estimado (19% Factura DIAN):</span>
                    <span className="font-mono text-slate-700">
                      ${pricing.ivaCop.toLocaleString('es-CO')} COP
                    </span>
                  </div>

                  <div className="pt-2.5 border-t-2 border-emerald-300 flex justify-between items-end">
                    <div>
                      <span className="text-[10px] text-slate-600 block uppercase font-bold tracking-wider">
                        Total {billingCycle === 'ANUAL' ? 'Facturado Anualmente' : 'Mensual'}:
                      </span>
                      <span className="text-[10px] text-emerald-700 font-semibold">IVA incluido (Factura DIAN)</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xl sm:text-2xl font-black text-emerald-700 font-mono">
                        ${pricing.totalWithIva.toLocaleString('es-CO')}
                      </span>
                      <span className="text-[10px] text-slate-500 block font-mono">
                        COP {billingCycle === 'ANUAL' ? '/año' : '/mes'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Scope acknowledgement (required) */}
                <label className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptsScope}
                    onChange={(e) => setAcceptsScope(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-emerald-500 shrink-0 cursor-pointer"
                  />
                  <span>
                    Entiendo que {DISCLAIMER_SHORT} {serviceModality === 'SOFTWARE_TERCERIZACION' ? 'El servicio incluye acompañamiento presencial con especialista HSEQ asignado y la suite cloud 100% bonificada.' : 'La plataforma optimiza los procesos de gestión y almacena la información de forma conectada.'}
                  </span>
                </label>

                {/* Submit Action */}
                <div className="pt-2 space-y-2">
                  {emailConflictError && (
                    <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-2 text-[11px] font-bold text-red-700">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{emailConflictError}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={isProcessing || !acceptsScope || Boolean(emailConflictError)}
                    className={`w-full py-3.5 px-4 rounded-xl disabled:opacity-50 font-black text-xs shadow-lg flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5 cursor-pointer ${
                      paymentMethod === 'WOMPI'
                        ? 'bg-[#00c389] hover:bg-[#00b07b] text-slate-950 shadow-[#00c389]/30'
                        : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-600/30'
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                        <span>Conectando con Pasarela Wompi...</span>
                      </>
                    ) : paymentMethod === 'WOMPI' ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>
                          Pagar en Línea con Wompi (${pricing.totalWithIva.toLocaleString('es-CO')} COP)
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Activar con Factura Electrónica & Enviar Credenciales</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-[10px] text-slate-500 pt-1">
                  <Lock className="w-3 h-3 text-emerald-700" />
                  <span>Pasarela Wompi Bancolombia • Cifrado SHA-256 & 256-bit SSL</span>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Visor de Pasarela Wompi Interactiva (cuando se ejecuta en modo pre-activación o fallback web) */}
        {wompiSimSession && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-xs">
              {/* Top Bar Wompi */}
              <div className="bg-[#0b1724] text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#00c389] text-slate-950 font-black text-base flex items-center justify-center">
                    W
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm tracking-tight text-white">wompi</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#00c389]/20 text-[#00c389] font-bold">
                        Grupo Bancolombia
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 block">
                      Comercio: AGAE SOLUTIONS S.A.S.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWompiSimSession(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Total a Pagar</span>
                    <span className="text-xl font-black text-slate-900 font-mono">
                      ${wompiSimSession.amountCop.toLocaleString('es-CO')} COP
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      Ref: <strong className="font-mono">{wompiSimSession.reference}</strong>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px]">
                      {wompiSubMethod}
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-1">
                      NIT {wompiSimSession.customerData.legalId}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Empresa:</span>
                    <span className="font-bold text-slate-800">{formData.companyName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pagador:</span>
                    <span className="font-semibold text-slate-800">{wompiSimSession.customerData.fullName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Correo comprobante:</span>
                    <span className="font-semibold text-emerald-700">{wompiSimSession.customerData.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Firma SHA-256:</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {wompiSimSession.signature.slice(0, 16)}...
                    </span>
                  </div>
                </div>

                {!wompiSimSession.tieneLlavesReales && (
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-[11px] leading-relaxed">
                    <strong className="font-black block text-sky-950 mb-0.5">
                      ✓ Pasarela Wompi Lista (Modo Prueba Pre-Activación)
                    </strong>
                    Cuando tengas tus llaves activas de Wompi (<code>pub_prod_...</code> y <code>prod_integrity_...</code>), pégalas en el botón <strong>Pasarela Wompi</strong> del Panel Administrador (<code>/?vista=admin</code>) para procesar cobros bancarios reales sin cambiar código.
                  </div>
                )}

                {wompiSimSession.tieneLlavesReales && (
                  <a
                    href={wompiSimSession.webCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <ExternalLink className="w-4 h-4 text-[#00c389]" />
                    <span>Abrir Portal Web Checkout Wompi en Nueva Pestaña</span>
                  </a>
                )}

                <div className="pt-1 flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={wompiSimProcessing}
                    onClick={async () => {
                      setWompiSimProcessing(true);
                      await completeAccountProvisioningAfterPayment(
                        wompiSimSession.reference,
                        `WOMPI-${wompiSubMethod}-${Date.now()}`
                      );
                    }}
                    className="w-full py-3.5 px-4 rounded-xl bg-[#00c389] hover:bg-[#00b07b] disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg shadow-[#00c389]/30 flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    {wompiSimProcessing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                        <span>Confirmando Pago Aprobado & Enviando Credenciales...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          Aprobar Pago en Línea (${wompiSimSession.amountCop.toLocaleString('es-CO')} COP) y Activar Cuenta
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={wompiSimProcessing}
                    onClick={() => setWompiSimSession(null)}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition"
                  >
                    Volver al Resumen de Compra
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
