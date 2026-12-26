'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  Building2,
  Users,
  Flame,
  HardHat,
  Leaf,
  Car,
  Award,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  ShoppingBag,
  Sparkles,
  Eye,
  Zap,
  CloudCheck,
  HelpCircle,
  ShieldCheck,
  Check,
  Layers,
  FileCheck2,
  Clock,
  MessageSquare,
  Search,
  Plus,
  Trash2,
  ExternalLink,
  ShieldAlert,
  PhoneCall,
  CheckSquare,
  CreditCard,
  Briefcase,
  Mail
} from 'lucide-react';
import {
  EconomicSector,
  CompanyCharacterization,
  ActivationEmailData,
  ModuleType
} from '@/types/characterization';
import { characterizationArchetypes, blankCompanyCharacterization } from '@/lib/characterization-mock';
import { ECONOMIC_SECTORS, sectorLabel } from '@/lib/ciiu';
import {
  OFFICIAL_CIIU_CATALOG,
  searchOfficialCiiu,
  getOfficialCiiuByCode,
  OfficialCiiuItem
} from '@/lib/ciiu-official-data';
import {
  formatSavedAt,
  loadDraft,
  loadDraftForNewCompanyWizard,
  saveDraft,
  archiveCompletedCompanyDraft,
  loadTenantCharacterization,
  normalizeNitKey
} from '@/lib/characterization-draft';
import {
  explainPesvLevel,
  explainSstStandards,
  withDerivedValues,
  calculateSstStandardsCount,
  determineSstCategory
} from '@/lib/applicability-engine';
import { WhatsAppIcon, whatsappLink } from '@/components/public/whatsapp-shared';
import {
  useAuth,
  saveProvisionedAccount,
  normalizeNitBase,
  checkLocalEmailConflict,
  verifyAccountAvailability
} from '@/lib/auth';
import { sendCredentialsByEmail } from '@/lib/auth-email-service';
import {
  calculateQuotePricing,
  fetchSoftwarePricingConfig,
  SoftwarePricingConfig
} from '@/lib/pricing-calculator';

interface SmartCharacterizationWizardProps {
  onClose?: () => void;
  onFinish?: () => void;
}

export type MaturityLevel = 'DESDE_CERO' | 'BASICO' | 'IMPLEMENTADO' | 'CERTIFICADO';
export type ServiceModality = 'SOLO_SOFTWARE' | 'SOFTWARE_TERCERIZACION';

// Tipos de servicio que se seleccionan en el paso 2
export type ServiceOptionId = 'SST' | 'AMBIENTAL' | 'PESV' | 'ISO';

export const SmartCharacterizationWizard: React.FC<SmartCharacterizationWizardProps> = ({
  onClose,
  onFinish
}) => {
  const {
    organization,
    characterization,
    updateCharacterization,
    applicabilityProfile,
    applyCharacterizationToPlatform,
    loadCharacterizationArchetype,
    activeWizardStep,
    setActiveWizardStep,
    portalView,
    setPortalView,
    setIsCheckoutModalOpen,
    sendActivationEmail,
    draftSavedAt,
    draftVersion,
    resetCharacterizationDraft,
    quoteState,
    updateQuoteState,
    showNotification
  } = useApp();
  const { user, logout } = useAuth();

  const [localChar, setLocalChar] = useState<CompanyCharacterization>(() => {
    const cleanBlank: CompanyCharacterization = {
      ...blankCompanyCharacterization,
      identification: {
        ...blankCompanyCharacterization.identification,
        razonSocial: ''
      }
    };

    if (portalView === 'wizard') {
      const draft = loadDraftForNewCompanyWizard();
      if (draft?.characterization?.identification) {
        return withDerivedValues({
          ...cleanBlank,
          ...draft.characterization,
          identification: {
            ...cleanBlank.identification,
            ...draft.characterization.identification,
          },
        });
      }
      return withDerivedValues(cleanBlank);
    }

    const tenantChar = loadTenantCharacterization(organization.nit || characterization.identification?.nit);
    if (tenantChar?.identification) {
      return withDerivedValues({
        ...cleanBlank,
        ...tenantChar,
        identification: {
          ...cleanBlank.identification,
          ...tenantChar.identification,
        },
      });
    }

    return characterization;
  });

  // Servicios seleccionados en el Paso 2 (por defecto SST está activo)
  const [selectedServices, setSelectedServices] = useState<ServiceOptionId[]>(() => {
    const list: ServiceOptionId[] = ['SST'];
    if (characterization.pesv.utilizaVehiculosParaActividades) list.push('PESV');
    if (characterization.environmental.generaResiduosPeligrosos) list.push('AMBIENTAL');
    if (characterization.iso.tieneIso9001 || characterization.iso.deseaCertificarse) list.push('ISO');
    return list;
  });

  // Módulos que el cliente contrata en el Paso 3
  const [selectedModulesToBuy, setSelectedModulesToBuy] = useState<ModuleType[]>(() => {
    const draft = loadDraft();
    if (draft?.selectedModules && draft.selectedModules.length > 0) {
      return draft.selectedModules;
    }
    return applicabilityProfile?.proposal?.selectedModules?.length > 0
      ? applicabilityProfile.proposal.selectedModules
      : ['SST'];
  });

  // Modalidad: Solo Software vs Software + Tercerización
  const [serviceModality, setServiceModality] = useState<ServiceModality>(() => {
    const draft = loadDraft();
    return (draft?.serviceModality as ServiceModality) || quoteState?.serviceModality || 'SOFTWARE_TERCERIZACION';
  });
  // Sistemas específicos tercerizados cuando elige Software + Tercerización
  const [outsourcedSystems, setOutsourcedSystems] = useState<ServiceOptionId[]>(() => {
    const draft = loadDraft();
    return (draft?.outsourcedSystems as ServiceOptionId[]) || quoteState?.outsourcedSystems || ['SST'];
  });

  // Búsqueda y autocompletado CIIU
  const [ciiuSearchQuery, setCiiuSearchQuery] = useState('');
  const [isCiiuDropdownOpen, setIsCiiuDropdownOpen] = useState(false);
  const [isAddingSecondaryCiiu, setIsAddingSecondaryCiiu] = useState(false);
  const [secondarySearchQuery, setSecondarySearchQuery] = useState('');

  const [confirmReset, setConfirmReset] = useState(false);
  const [isSavedPulsing, setIsSavedPulsing] = useState(false);
  const [showPricingDetails, setShowPricingDetails] = useState(false);
  const [emailConflictError, setEmailConflictError] = useState<string | null>(null);

  // Verificar en tiempo real si el correo ingresado ya está siendo utilizado por otra empresa / otro usuario
  useEffect(() => {
    const email = (localChar.identification.emailContacto || '').trim();
    const nit = localChar.identification.nit || '';
    const razonSocial = localChar.identification.razonSocial || '';

    if (!email || !email.includes('@')) {
      setEmailConflictError(null);
      return;
    }

    const localErr = checkLocalEmailConflict(email, nit, razonSocial);
    if (localErr) {
      setEmailConflictError(localErr);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      const check = await verifyAccountAvailability(email, nit, razonSocial);
      if (!cancelled) {
        setEmailConflictError(check.available ? null : (check.error || 'Este correo ya está utilizado por otro usuario.'));
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [localChar.identification.emailContacto, localChar.identification.nit, localChar.identification.razonSocial]);

  // Asegurar que activeWizardStep esté en rango 1..3
  const currentStep = Math.min(3, Math.max(1, activeWizardStep || 1));

  // Al entrar o cambiar de paso, iniciar siempre arriba de la página
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [currentStep]);

  // Sincronizar si cambia el draft externamente o se reinicia a ceros
  useEffect(() => {
    const draft = loadDraft();
    if (draft?.characterization) {
      setLocalChar(draft.characterization);
      if (draft.selectedModules) setSelectedModulesToBuy(draft.selectedModules);
      if (draft.serviceModality) setServiceModality(draft.serviceModality as ServiceModality);
      if (draft.outsourcedSystems) setOutsourcedSystems(draft.outsourcedSystems as ServiceOptionId[]);
    } else if (draftVersion > 0) {
      setLocalChar(
        withDerivedValues({
          ...blankCompanyCharacterization,
          identification: {
            ...blankCompanyCharacterization.identification,
            razonSocial: ''
          }
        })
      );
      setSelectedModulesToBuy(['SST']);
      setServiceModality('SOFTWARE_TERCERIZACION');
      setOutsourcedSystems(['SST']);
    }
  }, [draftVersion]);

  // Guardado automático continuo en localStorage y en el estado global de cotización
  useEffect(() => {
    const timer = setTimeout(() => {
      saveDraft({
        characterization: localChar,
        step: currentStep,
        selectedModules: selectedModulesToBuy,
        serviceModality,
        outsourcedSystems,
        billingCycle: 'MENSUAL'
      });
      updateQuoteState({
        serviceModality,
        selectedModules: selectedModulesToBuy,
        outsourcedSystems,
        billingCycle: 'MENSUAL',
        characterizationSnapshot: localChar
      });
      setIsSavedPulsing(true);
      setTimeout(() => setIsSavedPulsing(false), 800);
    }, 400);
    return () => clearTimeout(timer);
  }, [localChar, currentStep, selectedModulesToBuy, serviceModality, outsourcedSystems, updateQuoteState]);

  // Actualizador genérico de la caracterización con cálculo automático de valores derivados
  const handleUpdate = (updater: (prev: CompanyCharacterization) => CompanyCharacterization) => {
    setLocalChar(prev => {
      const next = updater(prev);
      const withDerived = withDerivedValues(next);
      return withDerived;
    });
  };

  // Alternar servicio en Paso 2
  const toggleService = (srv: ServiceOptionId) => {
    setSelectedServices(prev => {
      const next = prev.includes(srv)
        ? (prev.length <= 1 ? prev : prev.filter(s => s !== srv))
        : [...prev, srv];
      
      // Sincronizar sugerencia de compra
      if (!prev.includes(srv)) {
        if (srv === 'SST' && !selectedModulesToBuy.includes('SST')) setSelectedModulesToBuy(m => [...m, 'SST']);
        if (srv === 'AMBIENTAL' && !selectedModulesToBuy.includes('ENVIRONMENTAL')) setSelectedModulesToBuy(m => [...m, 'ENVIRONMENTAL']);
        if (srv === 'PESV' && !selectedModulesToBuy.includes('PESV')) setSelectedModulesToBuy(m => [...m, 'PESV']);
        if (srv === 'ISO' && !selectedModulesToBuy.some(m => ['ISO_9001', 'ISO_14001', 'ISO_45001'].includes(m))) {
          setSelectedModulesToBuy(m => [...m, 'ISO_9001']);
        }
      }
      return next;
    });
  };

  // Alternar módulo a comprar en Paso 3
  const toggleModule = (mod: ModuleType) => {
    setSelectedModulesToBuy(prev => {
      if (prev.includes(mod)) {
        if (prev.length <= 1) return prev; // Mantener al menos 1
        return prev.filter(m => m !== mod);
      } else {
        return [...prev, mod];
      }
    });
  };

  // Alternar sistema tercerizado
  const toggleOutsourcedSystem = (sys: ServiceOptionId) => {
    setOutsourcedSystems(prev => {
      if (prev.includes(sys)) {
        if (prev.length <= 1) return prev;
        return prev.filter(s => s !== sys);
      }
      return [...prev, sys];
    });
  };

  // Seleccionar actividad CIIU principal desde catálogo oficial
  const handleSelectPrincipalCiiu = (item: OfficialCiiuItem) => {
    handleUpdate(prev => ({
      ...prev,
      identification: {
        ...prev.identification,
        codigoCiiu: item.code,
        actividadEconomicaPrincipal: item.description,
        sectorEconomico: item.sector
      },
      sst: {
        ...prev.sst,
        // Sugerir clase de riesgo por defecto según actividad si no la ha modificado
        claseRiesgoArl: prev.sst.claseRiesgoArl || item.defaultRisk
      }
    }));
    setCiiuSearchQuery('');
    setIsCiiuDropdownOpen(false);
  };

  // Agregar actividad secundaria oficial
  const handleAddSecondaryCiiu = (item: OfficialCiiuItem) => {
    handleUpdate(prev => {
      const currentList = prev.identification.actividadesCiiu || [];
      if (currentList.some(a => a.code === item.code)) return prev;

      const updated = [
        ...currentList,
        {
          code: item.code,
          description: item.description,
          isPrincipal: false,
          sector: item.sector
        }
      ];

      return {
        ...prev,
        identification: {
          ...prev.identification,
          actividadesCiiu: updated,
          actividadesSecundarias: updated.filter(a => !a.isPrincipal).map(a => `${a.code} - ${a.description}`).join('; ')
        }
      };
    });
    setSecondarySearchQuery('');
    setIsAddingSecondaryCiiu(false);
  };

  // Remover actividad secundaria
  const handleRemoveSecondaryCiiu = (code: string) => {
    handleUpdate(prev => {
      const currentList = prev.identification.actividadesCiiu || [];
      const updated = currentList.filter(a => a.code !== code);
      return {
        ...prev,
        identification: {
          ...prev.identification,
          actividadesCiiu: updated,
          actividadesSecundarias: updated.filter(a => !a.isPrincipal).map(a => `${a.code} - ${a.description}`).join('; ')
        }
      };
    });
  };

  // Cargar arquetipo de prueba rápida en 1 clic
  const handleArchetypeSelect = (archetypeId: string) => {
    loadCharacterizationArchetype(archetypeId);
    const found = characterizationArchetypes.find(a => a.id === archetypeId);
    if (found?.template) {
      const merged = withDerivedValues({ ...localChar, ...found.template } as CompanyCharacterization);
      setLocalChar(merged);

      const services: ServiceOptionId[] = ['SST'];
      if (merged.pesv.utilizaVehiculosParaActividades) services.push('PESV');
      if (merged.environmental.generaResiduosPeligrosos || merged.highRisk.manejoSustanciasQuimicas) {
        services.push('AMBIENTAL');
      }
      if (merged.iso.tieneIso9001 || merged.iso.deseaCertificarse) {
        services.push('ISO');
      }
      setSelectedServices(services);

      const suggested: ModuleType[] = ['SST'];
      if (merged.pesv.utilizaVehiculosParaActividades) suggested.push('PESV');
      if (merged.environmental.generaResiduosPeligrosos) suggested.push('ENVIRONMENTAL');
      if (merged.iso.tieneIso9001) suggested.push('ISO_9001');
      setSelectedModulesToBuy(suggested);
    }
  };

  // ==============================================================
  // CÁLCULOS NORMATIVOS Y COMERCIALES ESTIMADOS
  // ==============================================================
  const sstClassification = useMemo(() => {
    return determineSstCategory(localChar);
  }, [localChar]);

  const sstExplanation = useMemo(() => {
    const risk = Number(localChar.sst.claseRiesgoArl) || 1;
    const isUpa = Boolean(localChar.identification.esUnidadProduccionAgropecuaria || localChar.size.esUnidadProduccionAgropecuaria);
    const permUpa = localChar.size.trabajadoresPermanentesUpa ?? localChar.identification.trabajadoresPermanentesUpa;
    return explainSstStandards(localChar.size.totalTrabajadores, risk, isUpa, permUpa);
  }, [
    localChar.size.totalTrabajadores,
    localChar.sst.claseRiesgoArl,
    localChar.identification.esUnidadProduccionAgropecuaria,
    localChar.size.esUnidadProduccionAgropecuaria,
    localChar.size.trabajadoresPermanentesUpa,
    localChar.identification.trabajadoresPermanentesUpa
  ]);

  const pesvExplanation = useMemo(() => {
    const isTransport = localChar.pesv.esActividadPrincipalTransporte ??
      (localChar.pesv.detallesPesv?.misionOrganizacional === 'TRANSPORTE_BIENES_PERSONAS');
    const veh = localChar.pesv.numeroVehiculosTotal ?? (localChar.pesv.detallesPesv?.numeroVehiculosTotal || 0);
    const dri = localChar.pesv.numeroConductoresTotal ?? (localChar.pesv.detallesPesv?.numeroConductoresTotal || 0);

    return explainPesvLevel(
      localChar.pesv.utilizaVehiculosParaActividades,
      isTransport,
      veh,
      dri
    );
  }, [localChar.pesv]);

  // Cotización calculada estricta según reglas de negocio AGAE:
  // - Riesgo IV y V con más de 50 trabajadores: DEBE remitirse a un asesor HSEQ para propuesta técnica a la medida.
  // - Riesgo IV y V (1 a 50 trabajadores): 48 horas presenciales a $85.000/h ($4.080.000) + $380.000 software = $4.460.000 + IVA
  // - Riesgo I, II, III (11 a 50 trabajadores): 32 horas presenciales a $75.000/h ($2.400.000) + $250.000 software = $2.650.000 + IVA
  // - Riesgo I, II (≤ 10 trabajadores, y microempresas): 24 horas presenciales a $55.000/h ($1.320.000) + $200.000 software = $1.520.000 + IVA
  // En modalidad Solo Software:
  // - Valor mínimo base inicia desde $250.000 + IVA por módulo para microempresa (1 a 10 trab.), escalando según tamaño (11-50: $380k, 51-200: $550k, >200: $750k).
  // - Entre más módulos contrate más económico (1 mod: 0%, 2 mod: 10%, 3 mod: 20%, 4+ mod: 30% OFF).
  // En todos los casos: Este valor es un estimado y puede variar si la organización cuenta con un riesgo adicional no identificado.
  const [pricingOverrides, setPricingOverrides] = useState<SoftwarePricingConfig | null>(null);

  useEffect(() => {
    fetchSoftwarePricingConfig().then(setPricingOverrides);
  }, []);

  const pricingEstimate = useMemo(() => {
    return calculateQuotePricing({
      workers: localChar.size.totalTrabajadores || 10,
      riskClass: Number(localChar.sst.claseRiesgoArl) || 1,
      serviceModality,
      selectedModules: selectedModulesToBuy,
      outsourcedSystems,
      billingCycle: 'MENSUAL',
      pricingOverrides
    });
  }, [localChar.size.totalTrabajadores, localChar.sst.claseRiesgoArl, selectedModulesToBuy, serviceModality, outsourcedSystems, pricingOverrides]);

  // Confirmar y aplicar automáticamente la caracterización a la plataforma
  const handleFinalizeAndActivate = async () => {
    const check = await verifyAccountAvailability(
      localChar.identification.emailContacto,
      localChar.identification.nit,
      localChar.identification.razonSocial
    );
    if (!check.available) {
      const msg = check.error || 'Este correo electrónico ya está siendo utilizado por otro usuario o empresa.';
      setEmailConflictError(msg);
      showNotification(msg, 'warning');
      return;
    }
    // Asegurar que no se transmitan sedes de muestra / al azar (Fontibón o Guayabal)
    const isMockSite = (s: any) =>
      s.id === 'site-bogota' ||
      s.id === 'site-medellin' ||
      s.nombre?.includes('Fontibón') ||
      s.nombre?.includes('Guayabal');
    const sanitizedSites = (localChar.sites || []).filter(s => !isMockSite(s));
    const effectiveSites = sanitizedSites.length > 0
      ? sanitizedSites.map((s, idx) =>
          idx === 0 && !(s.nombre || '').trim() ? { ...s, nombre: 'Sede Principal' } : s
        )
      : [{
      id: 'site-principal',
      nombre: 'Sede Principal',
      ubicacion: '',
      ciudad: localChar.identification.ciudad || 'Colombia',
      departamento: localChar.identification.departamento || '',
      tipoSede: 'PRINCIPAL' as any,
      actividadRealizada: 'Operaciones principales',
      numeroTrabajadores: localChar.size.totalTrabajadores || 1,
      horario: 'Lunes a Viernes',
      tipoOperacion: 'Principal',
      caracteristicasParticulares: '',
      tieneRiesgoEspecifico: ''
    }];

    const cleanNit = normalizeNitBase(localChar.identification.nit || '901695240') || '901695240';
    if (user && normalizeNitKey(user.nit || user.usuario) !== normalizeNitKey(cleanNit)) {
      await logout();
    }

    const updatedChar = withDerivedValues({ ...localChar, sites: effectiveSites });
    archiveCompletedCompanyDraft(updatedChar);
    setActiveWizardStep(1);
    updateCharacterization(updatedChar, 'Empresario / Prospección Web', 'Caracterización Ágil 3 Pasos AGAE');
    applyCharacterizationToPlatform(selectedModulesToBuy, updatedChar);

    const companyName = localChar.identification.razonSocial || 'Mi Empresa SAS';
    const contactName = localChar.identification.representanteLegal || 'Gerente General';
    const contactEmail = localChar.identification.emailContacto || 'gerencia@empresa.com';
    const slug = companyName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 15) || 'miempresa';

    const randomPasswordCode = Math.floor(1000 + Math.random() * 9000);
    const randomTokenCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const currentYear = new Date().getFullYear();

    const accessUsername = `admin.${cleanNit}`;
    const temporaryPassword = `Agae${currentYear}*${randomPasswordCode}`;

    const emailData: ActivationEmailData = {
      companyName: companyName,
      nit: localChar.identification.nit || cleanNit,
      contactName: contactName,
      email: contactEmail,
      planName: selectedModulesToBuy.length >= 4 ? 'Plan Empresarial Full Suite' : 'Plan Especializado a Medida',
      billingCycle: 'MENSUAL',
      totalCop: pricingEstimate.totalMonthly,
      assignedSubdomain: `https://${slug}.agaesolutions.com`,
      accessUsername: accessUsername,
      temporaryPassword: temporaryPassword,
      activationToken: `AGAE-ACT-${currentYear}-${randomTokenCode}`,
      activeModules: selectedModulesToBuy,
      sentAt: new Date().toISOString()
    };

    saveProvisionedAccount({
      usuario: accessUsername,
      clave: temporaryPassword,
      nombre: contactName,
      empresa: companyName,
      cargo: 'Gerente General / Administrador',
      rol: 'cliente',
      nit: cleanNit,
      email: contactEmail
    });

    // Enviar credenciales completas de acceso al correo registrado
    if (contactEmail && contactEmail.includes('@')) {
      sendCredentialsByEmail({
        toEmail: contactEmail,
        recipientName: contactName,
        companyName: companyName,
        nit: cleanNit,
        username: accessUsername,
        temporaryPassword: temporaryPassword,
        jobTitle: 'Gerente General / Administrador',
        role: 'Administrador Principal de Empresa',
        modules: selectedModulesToBuy
      }).catch(e => console.warn('Nota sobre envío de credenciales al caracterizar:', e));
    }

    if (onFinish) {
      onFinish();
    }
    sendActivationEmail(emailData);
  };

  const stepsList = [
    { num: 1, label: 'Datos de la Empresa', icon: Building2 },
    { num: 2, label: 'Operación y Necesidades', icon: Flame },
    { num: 3, label: 'Gestión Actual y Cotización', icon: ShoppingBag }
  ];

  const currentCiiuItem = useMemo(() => {
    return getOfficialCiiuByCode(localChar.identification.codigoCiiu);
  }, [localChar.identification.codigoCiiu]);

  const filteredCiiuList = useMemo(() => {
    return searchOfficialCiiu(ciiuSearchQuery, 10);
  }, [ciiuSearchQuery]);

  const filteredSecondaryList = useMemo(() => {
    return searchOfficialCiiu(secondarySearchQuery, 10);
  }, [secondarySearchQuery]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* 1. Encabezado Ejecutivo & Barra Superior del Asistente */}
      <div className="rounded-2xl p-4 sm:p-6 border border-emerald-100 bg-gradient-to-r from-white via-white to-emerald-50 shadow-[0_10px_40px_-18px_rgba(15,90,60,0.20)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 text-[10px] font-black rounded-md bg-emerald-600 text-white uppercase tracking-wider">
                Caracterización Oficial · 3 Pasos
              </span>
              <span className="text-xs text-slate-500 font-medium">
                AGAE SOLUTIONS · Marco Normativo Res. DIAN 000114, Res. 0312/19 y Res. 40595/22
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-1">
              Perfilamiento Normativo y Propuesta de Cotización
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Completa la información oficial de tu empresa y responde el cuestionario por sistema para identificar requisitos legales exactos y cotizar de inmediato.
            </p>
            
            {/* Auto-guardado y reseteo */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className={`inline-flex items-center gap-1.5 text-emerald-700 font-semibold transition-all ${isSavedPulsing ? 'scale-105 text-emerald-800' : ''}`}>
                <CloudCheck className="w-3.5 h-3.5" />
                <span>{draftSavedAt ? `Guardado automáticamente (${formatSavedAt(draftSavedAt)})` : 'Tu avance se guarda en tiempo real'}</span>
              </span>
              {confirmReset ? (
                <span className="inline-flex items-center gap-2 text-slate-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                  <span>¿Deseas reiniciar el formulario?</span>
                  <button type="button" onClick={() => { resetCharacterizationDraft(); setConfirmReset(false); }} className="font-bold text-rose-700 hover:underline cursor-pointer">Sí, borrar</button>
                  <button type="button" onClick={() => setConfirmReset(false)} className="font-semibold text-slate-500 hover:underline cursor-pointer">Cancelar</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmReset(true)} className="text-slate-400 hover:text-rose-700 hover:underline cursor-pointer">
                  Reiniciar datos
                </button>
              )}
            </div>
          </div>

          {/* Arquetipos de Ejemplo Rápido + Botón de Volver */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11px] text-slate-500 font-bold block w-full sm:w-auto">
              Cargar Muestra:
            </span>
            {characterizationArchetypes.slice(0, 3).map(arc => (
              <button
                key={arc.id}
                type="button"
                onClick={() => handleArchetypeSelect(arc.id)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-100 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 transition-all flex items-center gap-1 shadow-2xs cursor-pointer"
                title={arc.description}
              >
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>{arc.name.split(' ')[0]}</span>
              </button>
            ))}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="ml-auto px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                title="Volver a la página principal"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-emerald-700" />
                <span>Volver al Inicio</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Barra de Progreso de 3 Pasos */}
        <div className="mt-5 pt-4 border-t border-slate-200">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {stepsList.map(step => {
              const Icon = step.icon;
              const isCurrent = currentStep === step.num;
              const isCompleted = currentStep > step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveWizardStep(step.num)}
                  className={`p-2.5 sm:p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                    isCurrent
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-500/20'
                      : isCompleted
                      ? 'bg-emerald-50/80 text-emerald-900 border-emerald-300 hover:bg-emerald-100/60'
                      : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                    isCurrent ? 'bg-white/20 text-white' : isCompleted ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : step.num}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">
                      Paso 0{step.num}
                    </span>
                    <span className="text-xs sm:text-sm font-bold truncate block">
                      {step.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ==============================================================
          PASO 1: DATOS DE LA EMPRESA (Conservar campos + CIIU oficial DANE/DIAN + Riesgo ARL)
      ============================================================== */}
      {currentStep === 1 && (
        <div className="space-y-6 bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs animate-in fade-in duration-200">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 inline-block mb-1.5">
              Paso 1 de 3 · Datos de la Empresa
            </span>
            <h3 className="text-lg font-black text-slate-900">
              Identificación Oficial de la Organización
            </h3>
            <p className="text-xs text-slate-500">
              Conserva los campos fundamentales y selecciona tu código CIIU oficial conforme a la Resolución DIAN 000114 del 21 de diciembre de 2020 y DANE.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Razón Social */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <span>Razón Social o Nombre de la Empresa</span>
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Ej. Servicios Industriales & Comerciales S.A.S."
                value={localChar.identification.razonSocial}
                onChange={e => handleUpdate(prev => ({
                  ...prev,
                  identification: { ...prev.identification, razonSocial: e.target.value }
                }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none transition-all"
              />
            </div>

            {/* NIT */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <span>NIT / Identificación Tributaria</span>
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Ej. 901.000.000-1"
                value={localChar.identification.nit}
                onChange={e => handleUpdate(prev => ({
                  ...prev,
                  identification: { ...prev.identification, nit: e.target.value }
                }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none transition-all"
              />
            </div>

            {/* Representante Legal / Gerente General (Quien contrata) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Nombre del Gerente General / Representante Legal</span>
                <span className="text-[10px] text-slate-500 font-normal">Quien adquiere el servicio</span>
              </label>
              <input
                type="text"
                placeholder="Ej. Juan Carlos Silva Rincón"
                value={localChar.identification.representanteLegal || ''}
                onChange={e => handleUpdate(prev => ({
                  ...prev,
                  identification: { ...prev.identification, representanteLegal: e.target.value }
                }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none transition-all"
              />
            </div>

            {/* Correo Electrónico para Remitir Credenciales de Acceso */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Correo Electrónico para Remisión de Credenciales</span>
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <input
                type="email"
                placeholder="Ej. gerencia@miempresa.com"
                value={localChar.identification.emailContacto || ''}
                onChange={e => handleUpdate(prev => ({
                  ...prev,
                  identification: { ...prev.identification, emailContacto: e.target.value }
                }))}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:ring-2 outline-none transition-all ${
                  emailConflictError
                    ? 'border-rose-500 bg-rose-50/40 text-rose-900 focus:ring-rose-500/20 focus:border-rose-600'
                    : 'border-slate-300 focus:ring-emerald-500/20 focus:border-emerald-600'
                }`}
              />
              {emailConflictError ? (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{emailConflictError}</span>
                </div>
              ) : (
                <span className="text-[10px] text-slate-500 block">
                  A este correo se remitirá el enlace seguro de activación y creación de contraseña (debe ser único por empresa).
                </span>
              )}
            </div>

            {/* Actividad Económica CIIU Principal (Búsqueda Oficial DIAN / DANE) */}
            <div className="space-y-2 md:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <span>Actividad Económica Principal (Código CIIU Oficial)</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Fuente oficial: Resolución DIAN 000114 de 2020 y DANE. Escribe el código de 4 dígitos o palabra clave para buscar.
                  </p>
                </div>
                {localChar.identification.codigoCiiu && (
                  <span className="text-xs font-mono font-black text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-300 self-start sm:self-auto">
                    CIIU: {localChar.identification.codigoCiiu}
                  </span>
                )}
              </div>

              {/* Selector / Buscador CIIU Oficial */}
              <div className="relative">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar por código (ej. 4923, 4111, 8610) o palabra (ej. transporte, construcción, salud)..."
                      value={ciiuSearchQuery}
                      onChange={e => {
                        setCiiuSearchQuery(e.target.value);
                        setIsCiiuDropdownOpen(true);
                      }}
                      onFocus={() => setIsCiiuDropdownOpen(true)}
                      className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none"
                    />
                  </div>
                  {isCiiuDropdownOpen && (
                    <button
                      type="button"
                      onClick={() => setIsCiiuDropdownOpen(false)}
                      className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-xl"
                    >
                      Cerrar
                    </button>
                  )}
                </div>

                {/* Dropdown de Resultados Oficiales */}
                {isCiiuDropdownOpen && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-white border border-slate-300 rounded-xl shadow-xl divide-y divide-slate-100 animate-in fade-in">
                    {filteredCiiuList.length === 0 ? (
                      <div className="p-3 text-xs text-slate-500 text-center">
                        No se encontraron códigos CIIU para "{ciiuSearchQuery}". Prueba con otra palabra clave.
                      </div>
                    ) : (
                      filteredCiiuList.map(item => (
                        <div
                          key={item.code}
                          onClick={() => handleSelectPrincipalCiiu(item)}
                          className={`p-3 hover:bg-emerald-50 cursor-pointer transition-colors flex items-start justify-between gap-3 text-xs ${
                            localChar.identification.codigoCiiu === item.code ? 'bg-emerald-50/80 font-bold' : ''
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded text-[11px]">
                                {item.code}
                              </span>
                              <span className="font-bold text-slate-900">{item.description}</span>
                            </div>
                            <span className="text-[10px] text-slate-500 block mt-0.5">
                              Sección {item.section}: {item.sectionName}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 shrink-0">
                            Riesgo sugerido: {item.defaultRisk}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Actividad Principal Actual */}
              <div className="p-3 rounded-lg bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Actividad Principal Registrada:
                  </span>
                  <div className="text-xs font-bold text-slate-800">
                    <span className="text-emerald-700 font-mono font-black mr-2">
                      {localChar.identification.codigoCiiu || 'Sin código'}
                    </span>
                    {localChar.identification.actividadEconomicaPrincipal || 'Selecciona un código CIIU arriba'}
                  </div>
                </div>
                <div className="text-xs text-slate-600 bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
                  Sector: <strong>{sectorLabel(localChar.identification.sectorEconomico)}</strong>
                </div>
              </div>

              {/* Actividades Secundarias (Diferenciación Principal vs Secundarias) */}
              <div className="pt-2 border-t border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Actividades Económicas Secundarias
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Permite registrar varias actividades económicas secundarias si tu empresa opera en múltiples ramas.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddingSecondaryCiiu(!isAddingSecondaryCiiu)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar actividad secundaria</span>
                  </button>
                </div>

                {/* Buscador de Actividades Secundarias */}
                {isAddingSecondaryCiiu && (
                  <div className="p-3 rounded-xl bg-white border border-emerald-200 shadow-xs space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">Seleccionar código CIIU secundario:</span>
                      <button
                        type="button"
                        onClick={() => setIsAddingSecondaryCiiu(false)}
                        className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Buscar actividad secundaria por código o palabra..."
                      value={secondarySearchQuery}
                      onChange={e => setSecondarySearchQuery(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none focus:border-emerald-600"
                    />
                    <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {filteredSecondaryList.map(item => (
                        <div
                          key={item.code}
                          onClick={() => handleAddSecondaryCiiu(item)}
                          className="p-2 hover:bg-emerald-50 cursor-pointer text-xs flex items-center justify-between"
                        >
                          <div>
                            <span className="font-mono font-bold text-emerald-800 mr-2">{item.code}</span>
                            <span className="text-slate-800">{item.description}</span>
                          </div>
                          <span className="text-[10px] text-emerald-700 font-bold">+ Agregar</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lista de Actividades Secundarias Registradas */}
                {(localChar.identification.actividadesCiiu || []).filter(a => !a.isPrincipal).length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(localChar.identification.actividadesCiiu || [])
                      .filter(a => !a.isPrincipal)
                      .map(act => (
                        <span
                          key={act.code}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 shadow-2xs"
                        >
                          <span className="font-mono font-bold text-slate-900">{act.code}</span>
                          <span className="truncate max-w-[200px]" title={act.description}>{act.description}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSecondaryCiiu(act.code)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer ml-1"
                            title="Eliminar actividad secundaria"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">
                    Sin actividades secundarias adicionales (aplica solo la actividad principal).
                  </p>
                )}
              </div>
            </div>

            {/* Clase de Riesgo de la ARL (I a V) */}
            <div className="space-y-2 md:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <label className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <span>Clase de Riesgo de la ARL (Decreto 1072/15 y Res. 0312/19)</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Determina directamente si aplican 7, 21 o 60 estándares mínimos en SG-SST.
                  </p>
                </div>
                <span className="text-xs font-bold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-md border border-orange-200 self-start sm:self-auto">
                  Clase {['I', 'II', 'III', 'IV', 'V'][(localChar.sst.claseRiesgoArl || 1) - 1]} Seleccionada
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 pt-1">
                {[
                  { level: 1, roman: 'I', label: 'Mínimo', desc: 'Comercio, oficinas, servicios, educación' },
                  { level: 2, roman: 'II', label: 'Bajo', desc: 'Almacenes, confección, laboratorios' },
                  { level: 3, roman: 'III', label: 'Medio', desc: 'Manufactura ligera, alimentos, talleres' },
                  { level: 4, roman: 'IV', label: 'Alto', desc: 'Transporte, químicos, metalmecánica' },
                  { level: 5, roman: 'V', label: 'Máximo', desc: 'Construcción, minería, hidrocarburos' }
                ].map(r => {
                  const isSelected = (localChar.sst.claseRiesgoArl || 1) === r.level;
                  return (
                    <button
                      key={r.level}
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        sst: { ...prev.sst, claseRiesgoArl: r.level as any }
                      }))}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20 ring-2 ring-emerald-500/20'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`font-mono font-black text-sm ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                          Clase {r.roman}
                        </span>
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {r.label}
                        </span>
                      </div>
                      <p className={`text-[10px] leading-tight mt-1 line-clamp-2 ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>
                        {r.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Número de Trabajadores */}
            <div className="space-y-2 md:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-black text-slate-900 block">
                    Número Total de Trabajadores (Fuerza Laboral)
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Incluye colaboradores directos, temporales y contratistas permanentes.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={localChar.size.totalTrabajadores || ''}
                    onChange={e => {
                      const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                      handleUpdate(prev => ({
                        ...prev,
                        size: {
                          ...prev.size,
                          totalTrabajadores: val,
                          trabajadoresDirectos: Math.round(val * 0.8)
                        }
                      }));
                    }}
                    className="w-28 px-3 py-1.5 text-base font-black text-center text-emerald-800 bg-white rounded-lg border-2 border-emerald-300 outline-none font-mono"
                  />
                  <span className="text-xs font-bold text-slate-600">personas</span>
                </div>
              </div>

              {/* Botones de Rango Rápido */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { label: '1 a 10 (Microempresa · 7 Est.)', val: 7 },
                  { label: '11 a 50 (Pequeña · 21 Est.)', val: 25 },
                  { label: '51 a 200 (Mediana · 60 Est.)', val: 85 },
                  { label: 'Más de 200 (Grande · 60 Est.)', val: 240 }
                ].map(rango => (
                  <button
                    key={rango.val}
                    type="button"
                    onClick={() => handleUpdate(prev => ({
                      ...prev,
                      size: {
                        ...prev.size,
                        totalTrabajadores: rango.val,
                        trabajadoresDirectos: Math.round(rango.val * 0.8)
                      }
                    }))}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
                  >
                    {rango.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Unidad de Producción Agropecuaria (UPA) - Art. 7 y 8 Res. 0312/2019 */}
            <div className="space-y-3 md:col-span-2 p-4 rounded-xl bg-emerald-50/50 border border-emerald-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-black text-slate-900 cursor-pointer flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(localChar.identification.esUnidadProduccionAgropecuaria || localChar.size.esUnidadProduccionAgropecuaria)}
                        onChange={e => {
                          const val = e.target.checked;
                          handleUpdate(prev => ({
                            ...prev,
                            identification: {
                              ...prev.identification,
                              esUnidadProduccionAgropecuaria: val
                            },
                            size: {
                              ...prev.size,
                              esUnidadProduccionAgropecuaria: val,
                              trabajadoresPermanentesUpa: val ? (prev.size.trabajadoresPermanentesUpa || Math.min(10, prev.size.totalTrabajadores || 5)) : undefined
                            }
                          }));
                        }}
                        className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span>¿Es una Unidad de Producción Agropecuaria (UPA)?</span>
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Art. 7 y 8 Res. 0312/2019
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 pl-6">
                    Aplica a predios rurales dedicados a producción agrícola, pecuaria, forestal o piscícola (fincas, haciendas, granjas).
                  </p>
                </div>

                {Boolean(localChar.identification.esUnidadProduccionAgropecuaria || localChar.size.esUnidadProduccionAgropecuaria) && (
                  <div className="flex items-center gap-2 pl-6 sm:pl-0">
                    <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      Trabajadores permanentes:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={localChar.size.trabajadoresPermanentesUpa || ''}
                      placeholder="Ej. 4"
                      onChange={e => {
                        const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                        handleUpdate(prev => ({
                          ...prev,
                          identification: {
                            ...prev.identification,
                            trabajadoresPermanentesUpa: val
                          },
                          size: {
                            ...prev.size,
                            trabajadoresPermanentesUpa: val
                          }
                        }));
                      }}
                      className="w-20 px-2 py-1 text-sm font-black text-center text-emerald-900 bg-white rounded-lg border-2 border-emerald-400 outline-none font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Sugerencia automática si sector es agropecuario o CIIU 01-03 */}
              {(localChar.identification.sectorEconomico === 'AGROPECUARIO' || ['01', '02', '03'].some(c => (localChar.identification.codigoCiiu || '').startsWith(c))) &&
                !Boolean(localChar.identification.esUnidadProduccionAgropecuaria || localChar.size.esUnidadProduccionAgropecuaria) && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">🌾</span>
                    <span>Actividad agropecuaria detectada. Si este predio opera como finca o granja, activa la casilla de UPA para clasificar conforme al Artículo 7 u 8.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleUpdate(prev => ({
                        ...prev,
                        identification: { ...prev.identification, esUnidadProduccionAgropecuaria: true },
                        size: {
                          ...prev.size,
                          esUnidadProduccionAgropecuaria: true,
                          trabajadoresPermanentesUpa: Math.min(10, prev.size.totalTrabajadores || 5)
                        }
                      }));
                    }}
                    className="shrink-0 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer"
                  >
                    Activar UPA
                  </button>
                </div>
              )}

              {Boolean(localChar.identification.esUnidadProduccionAgropecuaria || localChar.size.esUnidadProduccionAgropecuaria) && (
                <div className="p-2.5 rounded-lg bg-white border border-emerald-200 text-[11px] text-slate-700 space-y-1">
                  <div className="font-bold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Régimen especial de Unidad de Producción Agropecuaria (UPA):</span>
                  </div>
                  <p>
                    {localChar.sst.claseRiesgoArl && localChar.sst.claseRiesgoArl >= 4 ? (
                      <span className="text-amber-800 font-semibold">
                        Por estar clasificada en riesgo IV o V (Art. 8), se remite al Capítulo III y aplican los 60 estándares mínimos.
                      </span>
                    ) : (localChar.size.trabajadoresPermanentesUpa || localChar.size.totalTrabajadores) <= 10 ? (
                      <span className="text-emerald-800 font-semibold">
                        Con 10 o menos trabajadores permanentes y riesgo I, II o III, aplican exclusivamente los <strong>3 criterios de SST del Artículo 7</strong> (no aplican los 7 estándares del Art. 3).
                      </span>
                    ) : (localChar.size.trabajadoresPermanentesUpa || localChar.size.totalTrabajadores) <= 50 ? (
                      <span className="text-slate-800 font-semibold">
                        Con 11 a 50 trabajadores permanentes y riesgo I, II o III, aplican los <strong>21 estándares del Artículo 9</strong>.
                      </span>
                    ) : (
                      <span className="text-slate-800 font-semibold">
                        Con más de 50 trabajadores permanentes, aplican los <strong>60 estándares del Capítulo III</strong>.
                      </span>
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Diagnóstico Normativo Res. 0312 de 2019 en Tiempo Real */}
            <div className="md:col-span-2 p-4 rounded-xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white shadow-md space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h4 className="text-xs font-black text-white tracking-wide uppercase">
                      Diagnóstico Normativo Res. 0312 de 2019 (Tiempo Real)
                    </h4>
                    <span className="text-[10px] text-teal-300">
                      Clasificación legal automática vinculante según trabajadores, riesgo y tipo de entidad
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                  <span className="px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-black">
                    {sstClassification.standardsCount === 3
                      ? '3 Criterios Básicos (UPA)'
                      : `${sstClassification.standardsCount} Estándares Mínimos`}
                  </span>
                  <span className="px-2 py-1 rounded-md bg-white/10 text-slate-200 text-xs font-mono font-bold">
                    {sstClassification.articleTitle}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Fundamento Legal</span>
                  <span className="font-bold text-white text-[11px] block mt-0.5">{sstClassification.normativeReference}</span>
                  <span className="text-[10px] text-emerald-300 font-semibold">{sstClassification.chapter}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 sm:col-span-2">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Justificación Legal de Aplicabilidad</span>
                  <p className="text-[11px] text-slate-200 mt-0.5 leading-relaxed">{sstClassification.legalJustification}</p>
                </div>
              </div>

              {sstClassification.isRemission && (
                <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span><strong>Nota de remisión expresa:</strong> Debido al nivel de riesgo {sstClassification.riskClass}, la norma remite a los 60 estándares del Capítulo III (Art. 16), sin admitir régimen simplificado.</span>
                </div>
              )}
            </div>

            {/* Cantidad de Sedes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Cantidad de Sedes o Centros de Trabajo</span>
                <span className="text-xs font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  {localChar.size.numeroSedes} Sede(s)
                </span>
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(num => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleUpdate(prev => ({
                      ...prev,
                      size: { ...prev.size, numeroSedes: num }
                    }))}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      localChar.size.numeroSedes === num
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {num === 5 ? '5+' : num}
                  </button>
                ))}
              </div>
            </div>

            {/* Ciudad Principal */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Ciudad o Municipio de la Sede Principal
              </label>
              <input
                type="text"
                placeholder="Ej. Bogotá D.C., Medellín, Cali, Barranquilla..."
                value={localChar.identification.ciudad}
                onChange={e => handleUpdate(prev => ({
                  ...prev,
                  identification: { ...prev.identification, ciudad: e.target.value }
                }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none transition-all"
              />
            </div>

            {/* Nombre de la Sede Principal (Sin sedes al azar) */}
            <div className="space-y-1.5 md:col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>Nombre de tu Sede Principal (Digitable)</span>
                <span className="text-[10px] text-slate-500 font-normal">Sin nombres al azar; podrás digitar y gestionar tus demás sedes en la plataforma</span>
              </label>
              <input
                type="text"
                placeholder="Ej. Sede Principal, Sede Central, Oficina Principal..."
                value={localChar.sites?.[0]?.nombre ?? 'Sede Principal'}
                onChange={e => {
                  const val = e.target.value;
                  handleUpdate(prev => {
                    const currentSites = prev.sites && prev.sites.length > 0 ? [...prev.sites] : [{
                      id: 'site-principal',
                      nombre: 'Sede Principal',
                      ubicacion: '',
                      ciudad: prev.identification.ciudad || 'Colombia',
                      departamento: '',
                      tipoSede: 'PRINCIPAL' as any,
                      actividadRealizada: 'Operaciones principales',
                      numeroTrabajadores: prev.size.totalTrabajadores || 1,
                      horario: 'Lunes a Viernes',
                      tipoOperacion: 'Principal',
                      caracteristicasParticulares: '',
                      tieneRiesgoEspecifico: ''
                    }];
                    currentSites[0] = { ...currentSites[0], nombre: val };
                    return { ...prev, sites: currentSites };
                  });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none transition-all"
              />
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          PASO 2: OPERACIÓN Y NECESIDADES
          1. Selector de Servicios (SST, Ambiental, PESV, ISO + Botón OTRO a WhatsApp)
          2. Cuestionarios dinámicos SOLO para los servicios seleccionados
      ============================================================== */}
      {currentStep === 2 && (
        <div className="space-y-6 bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs animate-in fade-in duration-200">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 inline-block mb-1.5">
              Paso 2 de 3 · Operación y Necesidades
            </span>
            <h3 className="text-lg font-black text-slate-900">
              Selección de Servicios y Cuestionario Especializado
            </h3>
            <p className="text-xs text-slate-500">
              Selecciona los sistemas requeridos para tu empresa. Las preguntas especializadas aparecerán únicamente para los sistemas que marques.
            </p>
          </div>

          {/* 1. SELECCIÓN DE SERVICIOS + BOTÓN DE OTRO DIRECTO A WHATSAPP */}
          <div className="space-y-3 p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white shadow-md">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 block mb-1">
                1. Selecciona los servicios que requiere tu organización:
              </span>
              <p className="text-xs text-slate-300">
                Marca los sistemas a diagnosticar. Si requieres capacitación o auditoría puntual, usa el botón directo de asesoría:
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* SST */}
              <button
                type="button"
                onClick={() => toggleService('SST')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  selectedServices.includes('SST')
                    ? 'bg-orange-500/20 border-orange-400 text-white shadow-md ring-2 ring-orange-500/30'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <HardHat className="w-5 h-5 text-orange-400" />
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                    selectedServices.includes('SST') ? 'bg-orange-500 border-orange-500 text-white' : 'border-white/30'
                  }`}>
                    {selectedServices.includes('SST') && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-xs font-black block">SG-SST</span>
                  <span className="text-[10px] text-slate-400 block leading-tight">Seguridad y Salud</span>
                </div>
              </button>

              {/* Ambiental */}
              <button
                type="button"
                onClick={() => toggleService('AMBIENTAL')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  selectedServices.includes('AMBIENTAL')
                    ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-md ring-2 ring-emerald-500/30'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Leaf className="w-5 h-5 text-emerald-400" />
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                    selectedServices.includes('AMBIENTAL') ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-white/30'
                  }`}>
                    {selectedServices.includes('AMBIENTAL') && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-xs font-black block">Ambiental</span>
                  <span className="text-[10px] text-slate-400 block leading-tight">PGIRS & Residuos</span>
                </div>
              </button>

              {/* PESV */}
              <button
                type="button"
                onClick={() => toggleService('PESV')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  selectedServices.includes('PESV')
                    ? 'bg-sky-500/20 border-sky-400 text-white shadow-md ring-2 ring-sky-500/30'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Car className="w-5 h-5 text-sky-400" />
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                    selectedServices.includes('PESV') ? 'bg-sky-500 border-sky-500 text-white' : 'border-white/30'
                  }`}>
                    {selectedServices.includes('PESV') && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-xs font-black block">PESV Vial</span>
                  <span className="text-[10px] text-slate-400 block leading-tight">Res. 40595 de 2022</span>
                </div>
              </button>

              {/* ISO */}
              <button
                type="button"
                onClick={() => toggleService('ISO')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  selectedServices.includes('ISO')
                    ? 'bg-purple-500/20 border-purple-400 text-white shadow-md ring-2 ring-purple-500/30'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Award className="w-5 h-5 text-purple-400" />
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                    selectedServices.includes('ISO') ? 'bg-purple-500 border-purple-500 text-white' : 'border-white/30'
                  }`}>
                    {selectedServices.includes('ISO') && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-xs font-black block">Sistemas ISO</span>
                  <span className="text-[10px] text-slate-400 block leading-tight">9001 / 14001 / 45001</span>
                </div>
              </button>
            </div>

            {/* BOTÓN DE OTRO: CAPACITACIÓN, ASESORÍA PUNTUAL, TALLER, AUDITORÍA (MANDA DIRECTO A WHATSAPP) */}
            <div className="pt-2">
              <a
                href={whatsappLink(
                  `Hola AGAE SOLUTIONS, me comunico desde la empresa ${localChar.identification.razonSocial || '(Sin razón social)'} (NIT: ${localChar.identification.nit || 'Pendiente'}). Requiero una cotización para CAPACITACIÓN, ASESORÍA PUNTUAL, TALLER O AUDITORÍA especializada en Seguridad y Salud, Ambiental o Vial.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#128c7e] via-[#25d366] to-[#128c7e] hover:opacity-95 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition-all cursor-pointer"
              >
                <WhatsAppIcon className="w-4 h-4 text-white shrink-0" />
                <span>¿Requieres Capacitación, Asesoría Puntual, Taller o Auditoría? Escríbenos directo a WhatsApp</span>
              </a>
            </div>
          </div>

          {/* ==============================================================
              2. CUESTIONARIO SST (Aparece únicamente si SST está seleccionado)
          ============================================================== */}
          {selectedServices.includes('SST') && (
            <div className="space-y-4 p-4 sm:p-5 rounded-2xl border-2 border-orange-200 bg-orange-50/20 animate-in fade-in">
              <div className="flex items-center gap-2.5 border-b border-orange-200 pb-2.5">
                <HardHat className="w-5 h-5 text-orange-600" />
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Preguntas de Seguridad y Salud en el Trabajo (SG-SST)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Criterios exactos según Resolución 4272/21, Res. 0491/20, Dec. 1072/15 y Res. 0312/19.
                  </p>
                </div>
              </div>

              {/* SST Pregunta 1: Alturas */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      1. ¿La empresa realiza trabajos en alturas?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Resolución 4272 de 2021: Trabajos con exposición al riesgo de caída a 2.0 m o más sobre un nivel inferior.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        highRisk: { ...prev.highRisk, trabajoAlturas: true }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        localChar.highRisk.trabajoAlturas
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        highRisk: { ...prev.highRisk, trabajoAlturas: false }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        !localChar.highRisk.trabajoAlturas
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                {localChar.highRisk.trabajoAlturas && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[11px] font-semibold text-slate-700">Frecuencia:</span>
                    {(['DIARIA', 'SEMANAL', 'MENSUAL', 'OCASIONAL'] as const).map(freq => (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          highRisk: {
                            ...prev.highRisk,
                            detallesAlturas: {
                              ...(prev.highRisk.detallesAlturas || { alturaMaximaMetros: 3, personalCertificado: true, sistemasProteccionCaidas: true }),
                              frecuencia: freq
                            }
                          }
                        }))}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          localChar.highRisk.detallesAlturas?.frecuencia === freq
                            ? 'bg-orange-100 text-orange-900 border-orange-300'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {freq}
                      </button>
                    ))}
                    <span className="text-[10px] text-orange-700 font-bold ml-auto">
                      ✓ Requerirá Coordinador de Alturas y equipos certificados
                    </span>
                  </div>
                )}
              </div>

              {/* SST Pregunta 2: Espacios Confinados */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      2. ¿La empresa realiza trabajos en espacios confinados?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Resolución 0491 de 2020: Tanques, silos, tuberías, pozos, cámaras o espacios no diseñados para ocupación continua.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        highRisk: { ...prev.highRisk, espaciosConfinados: true }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        localChar.highRisk.espaciosConfinados
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        highRisk: { ...prev.highRisk, espaciosConfinados: false }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        !localChar.highRisk.espaciosConfinados
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                {localChar.highRisk.espaciosConfinados && (
                  <div className="pt-2 border-t border-slate-100 text-[11px] text-orange-800 font-medium">
                    ✓ Aplica monitoreo de atmósferas, permiso de entrada, ventilación forzada y protocolo de rescate (Res. 0491/20).
                  </div>
                )}
              </div>

              {/* SST Pregunta 3: Caliente, Energías Peligrosas o Izaje */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      3. ¿La empresa realiza trabajos en caliente, actividades con energías peligrosas o izaje de cargas?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Decreto 1072 de 2015: Labores de alto riesgo técnico que exigen permisos de trabajo y bloqueo LOTO.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        highRisk: { ...prev.highRisk, trabajoCaliente: true }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        localChar.highRisk.trabajoCaliente
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        highRisk: { ...prev.highRisk, trabajoCaliente: false }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        !localChar.highRisk.trabajoCaliente
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                {localChar.highRisk.trabajoCaliente && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
                    {[
                      { id: 'CALIENTE_SOLDADURA', label: 'Soldadura / oxicorte (llama abierta)' },
                      { id: 'ENERGIAS_PELIGROSAS', label: 'Bloqueo energías (LOTO)' },
                      { id: 'IZAJE_CARGAS', label: 'Izaje mecánico de cargas' }
                    ].map(item => {
                      const list = (localChar.sst.trabajoCalienteTipos || ['CALIENTE_SOLDADURA']) as string[];
                      const isChecked = list.includes(item.id);
                      return (
                        <label key={item.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[11px] font-semibold text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              const updated = isChecked ? list.filter(x => x !== item.id) : [...list, item.id];
                              handleUpdate(prev => ({
                                ...prev,
                                sst: { ...prev.sst, trabajoCalienteTipos: updated as any }
                              }));
                            }}
                            className="rounded text-orange-600"
                          />
                          <span>{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SST Pregunta 4: Contratistas bajo control */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      4. ¿La empresa contrata trabajadores, contratistas o subcontratistas para ejecutar actividades bajo su control?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Decreto 1072 de 2015 Art. 2.2.4.6.28 y Res. 0312/19: Obligación de verificación de PILA, inducción y permisos previos.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        size: { ...prev.size, contratistas: Math.max(5, prev.size.contratistas) },
                        sst: { ...prev.sst, contrataTrabajadoresBajoControl: true }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        (localChar.size.contratistas > 0 || localChar.sst.contrataTrabajadoresBajoControl)
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        size: { ...prev.size, contratistas: 0 },
                        sst: { ...prev.sst, contrataTrabajadoresBajoControl: false }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        (localChar.size.contratistas === 0 && !localChar.sst.contrataTrabajadoresBajoControl)
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>

              {/* SST Pregunta 5: Estado de Implementación del SG-SST */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 block">
                      5. ¿La empresa tiene implementado el Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST)?
                    </span>
                    <span className="text-[11px] font-mono font-black text-orange-700 bg-orange-100 px-2 py-0.5 rounded">
                      {sstExplanation.count} Estándares Mínimos Aplicables
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Según {localChar.size.totalTrabajadores} trabajadores y Riesgo {localChar.sst.claseRiesgoArl}, aplica {sstExplanation.article}: {sstExplanation.reason}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                  {[
                    { id: 'COMPLETO', label: 'Sí, completamente implementado', desc: 'Contamos con auditoría y calificación al día' },
                    { id: 'PARCIAL', label: 'Parcialmente implementado', desc: 'Tenemos formatos o matrices pero requiere actualización' },
                    { id: 'NO_IMPLEMENTADO', label: 'No implementado', desc: 'Requerimos diseñarlo y estructurarlo desde cero' }
                  ].map(opt => {
                    const isSelected = (localChar.sst.estadoImplementacionSst || 'NO_IMPLEMENTADO') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          sst: { ...prev.sst, estadoImplementacionSst: opt.id as any }
                        }))}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-orange-50 border-orange-500 text-orange-950 font-bold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs">{opt.label}</div>
                        <div className="text-[10px] text-slate-500 font-normal mt-0.5">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SST Pregunta 6: Accidentes y Enfermedades Laborales */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      6. ¿La empresa ha presentado accidentes de trabajo, incidentes o enfermedades laborales?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Resolución 1401 de 2007 y Dec. 1072/15 Art. 2.2.4.6.32: Investigación obligatoria por equipo investigador en máximo 15 días.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        sst: { ...prev.sst, haPresentadoAccidentes: true, accidentalidadUltimoAno: Math.max(1, prev.sst.accidentalidadUltimoAno) }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        localChar.sst.haPresentadoAccidentes
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        sst: { ...prev.sst, haPresentadoAccidentes: false, accidentalidadUltimoAno: 0 }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        !localChar.sst.haPresentadoAccidentes
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>

              {/* SST Pregunta 7: Responsable del SG-SST y Acompañamiento Profesional */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    7. ¿La empresa cuenta con un responsable del SG-SST y requiere acompañamiento profesional?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Resolución 0312 de 2019: Perfil legal requerido según tamaño y riesgo (Técnico/Tecnólogo con licencia y curso 50h, o Profesional/Especialista con licencia vigente).
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                  {[
                    {
                      id: 'PROPIO_SOLO_SOFTWARE',
                      label: 'Responsable propio · Solo Software',
                      desc: 'Tenemos líder SST con licencia propia al día; solo requerimos la plataforma tecnológica.'
                    },
                    {
                      id: 'PROPIO_CON_ASESORIA',
                      label: 'Responsable propio + Asesoría',
                      desc: 'Tenemos líder interno pero requerimos horas de acompañamiento técnico y consultoría especializada.'
                    },
                    {
                      id: 'TERCERIZADO_EXTERNO',
                      label: 'No tenemos · Requerimos Tercerización',
                      desc: 'No contamos con personal con licencia SST; requerimos que un consultor de AGAE asuma el acompañamiento técnico.'
                    }
                  ].map(opt => {
                    const isSelected = (localChar.sst.responsableTipo || 'TERCERIZADO_EXTERNO') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          handleUpdate(prev => ({
                            ...prev,
                            sst: { ...prev.sst, responsableTipo: opt.id as any }
                          }));
                          if (opt.id === 'PROPIO_SOLO_SOFTWARE') {
                            setOutsourcedSystems(prev => prev.filter(s => s !== 'SST'));
                          } else {
                            if (!outsourcedSystems.includes('SST')) setOutsourcedSystems(prev => [...prev, 'SST']);
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-orange-50 border-orange-500 text-orange-950 font-bold shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs">{opt.label}</div>
                        <div className="text-[10px] text-slate-500 font-normal mt-1 leading-snug">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              3. CUESTIONARIO AMBIENTAL (Aparece únicamente si Ambiental está seleccionado)
          ============================================================== */}
          {selectedServices.includes('AMBIENTAL') && (
            <div className="space-y-4 p-4 sm:p-5 rounded-2xl border-2 border-emerald-200 bg-emerald-50/20 animate-in fade-in">
              <div className="flex items-center gap-2.5 border-b border-emerald-200 pb-2.5">
                <Leaf className="w-5 h-5 text-emerald-600" />
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Preguntas de Gestión Ambiental & Residuos
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Identificación de obligaciones según Decreto 1076 de 2015, Res. 591 de 2024 y normativas sectoriales.
                  </p>
                </div>
              </div>

              {/* Ambiental 1: Sector salud / PGIRASA */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      1. ¿La organización pertenece al sector salud o realiza actividades que generan residuos de atención en salud?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Resolución 591 de 2024: Verificación de obligatoriedad del PGIRASA (biosanitarios, cortopunzantes, fármacos).
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['SI', 'NO', 'NO_SABE'] as const).map(ans => (
                      <button
                        key={ans}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          environmental: { ...prev.environmental, perteneceSectorSaludPgirasa: ans }
                        }))}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          localChar.environmental.perteneceSectorSaludPgirasa === ans
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {ans === 'SI' ? 'Sí' : ans === 'NO' ? 'No' : 'No sabe'}
                      </button>
                    ))}
                  </div>
                </div>
                {localChar.environmental.perteneceSectorSaludPgirasa === 'SI' && (
                  <p className="text-[11px] text-emerald-800 font-semibold pt-1 border-t border-slate-100">
                    ✓ Aplica adopción e implementación obligatoria del PGIRASA (Res. 591/24) y manifiestos con gestor autorizado.
                  </p>
                )}
              </div>

              {/* Ambiental 2: Residuos peligrosos o posconsumo */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      2. ¿La organización genera residuos peligrosos o residuos sujetos a programas posconsumo?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Decreto 1076 de 2015: Aceites usados, baterías, RAEE, luminarias, envases de químicos o tintas.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['SI', 'NO', 'NO_SABE'] as const).map(ans => (
                      <button
                        key={ans}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          environmental: {
                            ...prev.environmental,
                            generaResiduosPeligrosos: ans === 'SI',
                            generaResiduosPosconsumoOpcion: ans
                          }
                        }))}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          localChar.environmental.generaResiduosPosconsumoOpcion === ans || (ans === 'SI' && localChar.environmental.generaResiduosPeligrosos && !localChar.environmental.generaResiduosPosconsumoOpcion)
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {ans === 'SI' ? 'Sí' : ans === 'NO' ? 'No' : 'No sabe'}
                      </button>
                    ))}
                  </div>
                </div>

                {localChar.environmental.generaResiduosPeligrosos && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-700 block">Marca los tipos generados:</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      {[
                        { id: 'ACEITES_USADOS', label: 'Aceites usados / filtros' },
                        { id: 'BATERIAS', label: 'Baterías plomo-ácido / pilas' },
                        { id: 'RAEE', label: 'RAEE (computadores/celulares)' },
                        { id: 'ENVASES_QUIMICOS', label: 'Envases sustancias químicas' },
                        { id: 'LUMINARIAS', label: 'Tubos / luminarias' },
                        { id: 'TRAPOS_CONTAMINADOS', label: 'Trapos con hidrocarburos' }
                      ].map(t => {
                        const list = localChar.environmental.tiposRespelSeleccionados || ['ACEITES_USADOS'];
                        const isChecked = list.includes(t.id);
                        return (
                          <label key={t.id} className="flex items-center gap-1.5 p-1.5 rounded-lg bg-emerald-50/60 border border-emerald-100 text-[11px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const nextList = isChecked ? list.filter(x => x !== t.id) : [...list, t.id];
                                handleUpdate(prev => ({
                                  ...prev,
                                  environmental: { ...prev.environmental, tiposRespelSeleccionados: nextList }
                                }));
                              }}
                              className="rounded text-emerald-600"
                            />
                            <span>{t.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Ambiental 3: Vertimientos no domésticos o emisiones */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      3. ¿La organización realiza vertimientos de aguas residuales no domésticas o genera emisiones atmosféricas por sus procesos?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Decreto 1076 de 2015: Aguas de lavado industrial, grasas, calderas, hornos o chimeneas.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['SI', 'NO', 'NO_SABE'] as const).map(ans => (
                      <button
                        key={ans}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          environmental: { ...prev.environmental, generaVertimientosOEmisiones: ans, generaVertimientos: ans === 'SI' }
                        }))}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          localChar.environmental.generaVertimientosOEmisiones === ans
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {ans === 'SI' ? 'Sí' : ans === 'NO' ? 'No' : 'No sabe'}
                      </button>
                    ))}
                  </div>
                </div>

                {localChar.environmental.generaVertimientosOEmisiones === 'SI' && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
                    {[
                      { id: 'VERTIMIENTOS_NO_DOMESTICOS', label: 'Vertimientos de aguas no domésticas (trampa de grasas/PTAR)' },
                      { id: 'EMISIONES_FUENTES_FIJAS', label: 'Fuentes fijas de emisión (calderas, chimeneas, generadores)' }
                    ].map(item => {
                      const list = (localChar.environmental.tiposVertimientosEmisiones || ['VERTIMIENTOS_NO_DOMESTICOS']) as string[];
                      const isChecked = list.includes(item.id);
                      return (
                        <label key={item.id} className="flex items-center gap-1.5 p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              const updated = isChecked ? list.filter(x => x !== item.id) : [...list, item.id];
                              handleUpdate(prev => ({
                                ...prev,
                                environmental: { ...prev.environmental, tiposVertimientosEmisiones: updated as any }
                              }));
                            }}
                            className="rounded text-emerald-600"
                          />
                          <span>{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ambiental 4: Fuentes propias de agua, sustancias químicas o permisos ambientales */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      4. ¿La organización utiliza agua de fuentes propias, sustancias químicas o desarrolla actividades que puedan requerir permisos ambientales?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Decreto 1076 de 2015: Concesión de aguas, almacenamiento de químicos o trámites ante Corporaciones Autónomas Regionales (CAR).
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['SI', 'NO', 'NO_SABE'] as const).map(ans => (
                      <button
                        key={ans}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          environmental: { ...prev.environmental, utilizaFuentesPropiasOPermisos: ans }
                        }))}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          localChar.environmental.utilizaFuentesPropiasOPermisos === ans
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {ans === 'SI' ? 'Sí' : ans === 'NO' ? 'No' : 'No sabe'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ambiental 5: Sistema de Gestión Ambiental (SGA) */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    5. ¿La organización cuenta con un Sistema de Gestión Ambiental (SGA)?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Identifica estado de avance y necesidad de implementación, mantenimiento o norma ISO 14001.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                  {[
                    { id: 'IMPLEMENTADO', label: 'Sí, implementado y al día' },
                    { id: 'PARCIAL', label: 'Parcialmente implementado' },
                    { id: 'NO_TIENE', label: 'No cuenta con SGA' }
                  ].map(opt => {
                    const isSelected = (localChar.environmental.estadoSga || 'NO_TIENE') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          environmental: { ...prev.environmental, estadoSga: opt.id as any }
                        }))}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              4. CUESTIONARIO VIAL / PESV (Res. 40595 de 2022 - Misionalidad 1 vs 2, vehículos y conductores)
          ============================================================== */}
          {selectedServices.includes('PESV') && (
            <div className="space-y-4 p-4 sm:p-5 rounded-2xl border-2 border-sky-200 bg-sky-50/20 animate-in fade-in">
              <div className="flex items-center gap-2.5 border-b border-sky-200 pb-2.5">
                <Car className="w-5 h-5 text-sky-600" />
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Preguntas de Seguridad Vial (Plan Estratégico de Seguridad Vial - PESV)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Resolución 20223040040595 de 2022 (Tabla 1 del Anexo 63): Clasificación técnica según misionalidad, flota y conductores.
                  </p>
                </div>
              </div>

              {/* PESV Pregunta 1: Misionalidad 1 vs Misionalidad 2 */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      1. ¿La actividad principal de la organización es prestar servicios de transporte terrestre automotor?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Sí: Clasifica como Misionalidad 1 (Transporte) • No: Clasifica como Misionalidad 2 (Empresa con flota de apoyo/distribución).
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        pesv: {
                          ...prev.pesv,
                          utilizaVehiculosParaActividades: true,
                          esActividadPrincipalTransporte: true,
                          detallesPesv: {
                            ...(prev.pesv?.detallesPesv || {}),
                            misionOrganizacional: 'TRANSPORTE_BIENES_PERSONAS',
                            numeroVehiculosTotal: prev.pesv?.numeroVehiculosTotal ?? prev.pesv?.detallesPesv?.numeroVehiculosTotal ?? 0,
                            vehiculosPropios: prev.pesv?.detallesPesv?.vehiculosPropios ?? 0,
                            vehiculosArrendados: prev.pesv?.detallesPesv?.vehiculosArrendados ?? 0,
                            vehiculosContratados: prev.pesv?.detallesPesv?.vehiculosContratados ?? 0,
                            vehiculosTerceros: prev.pesv?.detallesPesv?.vehiculosTerceros ?? 0,
                            numeroConductoresTotal: prev.pesv?.numeroConductoresTotal ?? prev.pesv?.detallesPesv?.numeroConductoresTotal ?? 0,
                            conductoresDirectos: prev.pesv?.detallesPesv?.conductoresDirectos ?? 0,
                            conductoresContratistas: prev.pesv?.detallesPesv?.conductoresContratistas ?? 0,
                            tiposFlota: prev.pesv?.detallesPesv?.tiposFlota || {
                              motocicletas: 0,
                              vehiculosLivianos: 0,
                              vehiculosPesados: 0,
                              maquinariaAmarilla: 0
                            },
                            operaciones: prev.pesv?.detallesPesv?.operaciones || {
                              transportePasajeros: false,
                              transporteMercancias: false,
                              distribucionUrbana: false,
                              mensajeria: false,
                              transporteSustanciasPeligrosas: false,
                              desplazamientosLaborales: false
                            },
                            frecuenciaUtilizacion: prev.pesv?.detallesPesv?.frecuenciaUtilizacion || 'DIARIA',
                            areaGeograficaOperacion: prev.pesv?.detallesPesv?.areaGeograficaOperacion || 'LOCAL'
                          }
                        }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        localChar.pesv.esActividadPrincipalTransporte === true
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Sí (Misionalidad 1)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(prev => ({
                        ...prev,
                        pesv: {
                          ...prev.pesv,
                          utilizaVehiculosParaActividades: true,
                          esActividadPrincipalTransporte: false,
                          detallesPesv: {
                            ...(prev.pesv?.detallesPesv || {}),
                            misionOrganizacional: 'APOYO_NO_TRANSPORTE',
                            numeroVehiculosTotal: prev.pesv?.numeroVehiculosTotal ?? prev.pesv?.detallesPesv?.numeroVehiculosTotal ?? 0,
                            vehiculosPropios: prev.pesv?.detallesPesv?.vehiculosPropios ?? 0,
                            vehiculosArrendados: prev.pesv?.detallesPesv?.vehiculosArrendados ?? 0,
                            vehiculosContratados: prev.pesv?.detallesPesv?.vehiculosContratados ?? 0,
                            vehiculosTerceros: prev.pesv?.detallesPesv?.vehiculosTerceros ?? 0,
                            numeroConductoresTotal: prev.pesv?.numeroConductoresTotal ?? prev.pesv?.detallesPesv?.numeroConductoresTotal ?? 0,
                            conductoresDirectos: prev.pesv?.detallesPesv?.conductoresDirectos ?? 0,
                            conductoresContratistas: prev.pesv?.detallesPesv?.conductoresContratistas ?? 0,
                            tiposFlota: prev.pesv?.detallesPesv?.tiposFlota || {
                              motocicletas: 0,
                              vehiculosLivianos: 0,
                              vehiculosPesados: 0,
                              maquinariaAmarilla: 0
                            },
                            operaciones: prev.pesv?.detallesPesv?.operaciones || {
                              transportePasajeros: false,
                              transporteMercancias: false,
                              distribucionUrbana: false,
                              mensajeria: false,
                              transporteSustanciasPeligrosas: false,
                              desplazamientosLaborales: false
                            },
                            frecuenciaUtilizacion: prev.pesv?.detallesPesv?.frecuenciaUtilizacion || 'DIARIA',
                            areaGeograficaOperacion: prev.pesv?.detallesPesv?.areaGeograficaOperacion || 'LOCAL'
                          }
                        }
                      }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        localChar.pesv.esActividadPrincipalTransporte === false
                          ? 'bg-slate-800 text-white border-slate-800 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      No (Misionalidad 2)
                    </button>
                  </div>
                </div>
              </div>

              {/* PESV Pregunta 2: Cantidad de vehículos */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      2. ¿Cuántos vehículos automotores y no automotores propios, arrendados o administrados utiliza la organización?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Incluye camiones, camionetas, automóviles, motocicletas y bicicletas utilizadas para labores.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={localChar.pesv.numeroVehiculosTotal ?? (localChar.pesv.detallesPesv?.numeroVehiculosTotal || 0)}
                      onFocus={e => e.target.select()}
                      onChange={e => {
                        const count = Math.max(0, parseInt(e.target.value, 10) || 0);
                        handleUpdate(prev => ({
                          ...prev,
                          pesv: {
                            ...prev.pesv,
                            utilizaVehiculosParaActividades: count > 0 || (prev.pesv?.numeroConductoresTotal || 0) > 0,
                            numeroVehiculosTotal: count,
                            detallesPesv: {
                              ...(prev.pesv?.detallesPesv || {}),
                              misionOrganizacional: prev.pesv?.esActividadPrincipalTransporte ? 'TRANSPORTE_BIENES_PERSONAS' : 'APOYO_NO_TRANSPORTE',
                              numeroVehiculosTotal: count,
                              vehiculosPropios: count,
                              vehiculosArrendados: prev.pesv?.detallesPesv?.vehiculosArrendados ?? 0,
                              vehiculosContratados: prev.pesv?.detallesPesv?.vehiculosContratados ?? 0,
                              vehiculosTerceros: prev.pesv?.detallesPesv?.vehiculosTerceros ?? 0,
                              numeroConductoresTotal: prev.pesv?.numeroConductoresTotal ?? prev.pesv?.detallesPesv?.numeroConductoresTotal ?? 0,
                              conductoresDirectos: prev.pesv?.detallesPesv?.conductoresDirectos ?? 0,
                              conductoresContratistas: prev.pesv?.detallesPesv?.conductoresContratistas ?? 0,
                              tiposFlota: prev.pesv?.detallesPesv?.tiposFlota || {
                                motocicletas: 0,
                                vehiculosLivianos: count,
                                vehiculosPesados: 0,
                                maquinariaAmarilla: 0
                              },
                              operaciones: prev.pesv?.detallesPesv?.operaciones || {
                                transportePasajeros: false,
                                transporteMercancias: false,
                                distribucionUrbana: false,
                                mensajeria: false,
                                transporteSustanciasPeligrosas: false,
                                desplazamientosLaborales: false
                              },
                              frecuenciaUtilizacion: prev.pesv?.detallesPesv?.frecuenciaUtilizacion || 'DIARIA',
                              areaGeograficaOperacion: prev.pesv?.detallesPesv?.areaGeograficaOperacion || 'LOCAL'
                            }
                          }
                        }));
                      }}
                      className="w-20 px-2 py-1 text-center font-mono font-bold text-sky-900 bg-white border-2 border-sky-300 rounded-lg outline-none text-sm"
                    />
                    <span className="text-xs font-semibold text-slate-600">vehículos</span>
                  </div>
                </div>
              </div>

              {/* PESV Pregunta 3: Conductores contratados o administrados */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 block">
                      3. ¿Cuántos conductores contrata o administra la organización, incluidos los vinculados mediante terceros?
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Conductores directos, tercerizados, mensajeros motorizados o colaboradores que conducen en jornada laboral.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={localChar.pesv.numeroConductoresTotal ?? (localChar.pesv.detallesPesv?.numeroConductoresTotal || 0)}
                      onFocus={e => e.target.select()}
                      onChange={e => {
                        const count = Math.max(0, parseInt(e.target.value, 10) || 0);
                        handleUpdate(prev => ({
                          ...prev,
                          pesv: {
                            ...prev.pesv,
                            utilizaVehiculosParaActividades: count > 0 || (prev.pesv?.numeroVehiculosTotal || 0) > 0,
                            numeroConductoresTotal: count,
                            detallesPesv: {
                              ...(prev.pesv?.detallesPesv || {}),
                              misionOrganizacional: prev.pesv?.esActividadPrincipalTransporte ? 'TRANSPORTE_BIENES_PERSONAS' : 'APOYO_NO_TRANSPORTE',
                              numeroVehiculosTotal: prev.pesv?.numeroVehiculosTotal ?? prev.pesv?.detallesPesv?.numeroVehiculosTotal ?? 0,
                              vehiculosPropios: prev.pesv?.detallesPesv?.vehiculosPropios ?? 0,
                              vehiculosArrendados: prev.pesv?.detallesPesv?.vehiculosArrendados ?? 0,
                              vehiculosContratados: prev.pesv?.detallesPesv?.vehiculosContratados ?? 0,
                              vehiculosTerceros: prev.pesv?.detallesPesv?.vehiculosTerceros ?? 0,
                              numeroConductoresTotal: count,
                              conductoresDirectos: count,
                              conductoresContratistas: prev.pesv?.detallesPesv?.conductoresContratistas ?? 0,
                              tiposFlota: prev.pesv?.detallesPesv?.tiposFlota || {
                                motocicletas: 0,
                                vehiculosLivianos: 0,
                                vehiculosPesados: 0,
                                maquinariaAmarilla: 0
                              },
                              operaciones: prev.pesv?.detallesPesv?.operaciones || {
                                transportePasajeros: false,
                                transporteMercancias: false,
                                distribucionUrbana: false,
                                mensajeria: false,
                                transporteSustanciasPeligrosas: false,
                                desplazamientosLaborales: false
                              },
                              frecuenciaUtilizacion: prev.pesv?.detallesPesv?.frecuenciaUtilizacion || 'DIARIA',
                              areaGeograficaOperacion: prev.pesv?.detallesPesv?.areaGeograficaOperacion || 'LOCAL'
                            }
                          }
                        }));
                      }}
                      className="w-20 px-2 py-1 text-center font-mono font-bold text-sky-900 bg-white border-2 border-sky-300 rounded-lg outline-none text-sm"
                    />
                    <span className="text-xs font-semibold text-slate-600">conductores</span>
                  </div>
                </div>

                {/* Resultado y clasificación técnica según Res. 40595 de 2022 */}
                <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-950 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Clasificación PESV Autocalculada:</span>
                    <span className="font-mono font-black text-sky-900 bg-white px-2 py-0.5 rounded border border-sky-300">
                      Nivel {pesvExplanation.level}
                    </span>
                  </div>
                  <p className="text-[11px] text-sky-800 leading-relaxed">
                    {pesvExplanation.reason}
                  </p>
                </div>
              </div>

              {/* PESV Pregunta 4: Cuenta con PESV actualmente */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    4. ¿La organización cuenta actualmente con un Plan Estratégico de Seguridad Vial (PESV)?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Identifica si requiere estructuración desde cero, actualización metodológica o acompañamiento.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                  {[
                    { id: 'IMPLEMENTADO', label: 'Sí, implementado' },
                    { id: 'PARCIAL', label: 'Parcialmente' },
                    { id: 'NO_TIENE', label: 'No cuenta con PESV' }
                  ].map(opt => {
                    const isSelected = (localChar.pesv.estadoPesv || 'NO_TIENE') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleUpdate(prev => ({
                          ...prev,
                          pesv: { ...prev.pesv, estadoPesv: opt.id as any }
                        }))}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-sky-50 border-sky-500 text-sky-950 font-bold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              5. CUESTIONARIO ISO 9001 / 14001 / 45001 (Aparece si ISO está seleccionado)
          ============================================================== */}
          {selectedServices.includes('ISO') && (
            <div className="space-y-4 p-4 sm:p-5 rounded-2xl border-2 border-purple-200 bg-purple-50/20 animate-in fade-in">
              <div className="flex items-center gap-2.5 border-b border-purple-200 pb-2.5">
                <Award className="w-5 h-5 text-purple-600" />
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Preguntas de Sistemas de Gestión ISO (9001, 14001 o 45001)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Estructura HLS de Alto Nivel para Calidad, Gestión Ambiental y Seguridad en el Trabajo.
                  </p>
                </div>
              </div>

              {/* ISO Pregunta 1: Qué sistemas tiene o desea implementar */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    1. ¿Qué sistemas de gestión ISO tiene implementados o desea implementar su organización?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Selecciona una o varias normas de interés:
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                  {[
                    { id: 'ISO_9001', name: 'ISO 9001', label: 'Gestión de la Calidad', desc: 'Enfoque al cliente, procesos y mejora continua' },
                    { id: 'ISO_14001', name: 'ISO 14001', label: 'Gestión Ambiental', desc: 'Sostenibilidad, aspectos ambientales y ciclo de vida' },
                    { id: 'ISO_45001', name: 'ISO 45001', label: 'Seguridad y Salud en el Trabajo', desc: 'Prevención de lesiones y condiciones laborales seguras' }
                  ].map(isoItem => {
                    const list = localChar.iso.sistemasIsoSeleccionados || ['ISO_9001'];
                    const isChecked = list.includes(isoItem.id as any);
                    return (
                      <div
                        key={isoItem.id}
                        onClick={() => {
                          const updated = isChecked
                            ? (list.length > 1 ? list.filter(x => x !== isoItem.id) : list)
                            : [...list, isoItem.id as any];
                          handleUpdate(prev => ({
                            ...prev,
                            iso: { ...prev.iso, sistemasIsoSeleccionados: updated }
                          }));
                        }}
                        className={`p-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                          isChecked
                            ? 'bg-purple-50/70 border-purple-500 text-purple-950 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-purple-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-purple-800">{isoItem.name}</span>
                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                              isChecked ? 'bg-purple-600 border-purple-600 text-white' : 'border-slate-300 bg-white'
                            }`}>
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          </div>
                          <span className="text-xs font-semibold block text-slate-900 mt-1">{isoItem.label}</span>
                          <p className="text-[10px] text-slate-500 font-normal leading-snug mt-0.5">{isoItem.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ISO Pregunta 2: Estado actual de cada sistema */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    2. ¿Cuál es el estado actual de cada sistema de gestión seleccionado?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Selecciona la condición actual de implementación o certificación:
                  </span>
                </div>

                {(() => {
                  const selectedIsos = localChar.iso.sistemasIsoSeleccionados && localChar.iso.sistemasIsoSeleccionados.length > 0
                    ? localChar.iso.sistemasIsoSeleccionados
                    : ['ISO_14001'];

                  const statusOptions = [
                    { id: 'CERTIFICADO', label: 'Implementado y certificado' },
                    { id: 'IMPLEMENTADO_SIN_CERT', label: 'Implementado, sin certificación' },
                    { id: 'EN_PROCESO', label: 'En proceso de implementación' },
                    { id: 'NO_IMPLEMENTADO', label: 'No implementado' }
                  ] as const;

                  const isoNameLabels: Record<string, string> = {
                    ISO_9001: 'ISO 9001 (Calidad)',
                    ISO_14001: 'ISO 14001 (Gestión Ambiental)',
                    ISO_45001: 'ISO 45001 (Seguridad y Salud en el Trabajo)'
                  };

                  // Si solo hay un sistema seleccionado (caso común, como en la captura)
                  if (selectedIsos.length === 1) {
                    const singleKey = selectedIsos[0];
                    const activeStatus = localChar.iso.estadoIsoPorNorma?.[singleKey] || localChar.iso.estadoActualIso || 'NO_IMPLEMENTADO';
                    return (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-purple-900 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                          <span>Norma evaluada: {isoNameLabels[singleKey] || singleKey}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                          {statusOptions.map(statusOpt => {
                            const isSelected = activeStatus === statusOpt.id;
                            return (
                              <button
                                key={statusOpt.id}
                                type="button"
                                onClick={() => {
                                  handleUpdate(prev => {
                                    const prevMap = prev.iso.estadoIsoPorNorma || {};
                                    return {
                                      ...prev,
                                      iso: {
                                        ...prev.iso,
                                        estadoActualIso: statusOpt.id,
                                        estadoIsoPorNorma: {
                                          ...prevMap,
                                          [singleKey]: statusOpt.id
                                        },
                                        estaCertificada: statusOpt.id === 'CERTIFICADO',
                                        estaImplementandoAlgunaNorma: statusOpt.id === 'EN_PROCESO'
                                      }
                                    };
                                  });
                                }}
                                className={`p-2.5 rounded-xl text-[11px] font-semibold text-left transition-all cursor-pointer border flex items-center justify-between gap-1.5 ${
                                  isSelected
                                    ? 'bg-purple-100/90 border-purple-600 text-purple-950 font-bold shadow-xs ring-2 ring-purple-500/20'
                                    : 'bg-slate-50 hover:bg-purple-50/60 text-slate-700 border-slate-200 hover:border-purple-300'
                                }`}
                              >
                                <span>{statusOpt.label}</span>
                                <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected ? 'bg-purple-600 border-purple-600 text-white' : 'border-slate-300 bg-white'
                                }`}>
                                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  // Si hay múltiples sistemas seleccionados, mostrar fila para cada uno
                  return (
                    <div className="space-y-3">
                      {selectedIsos.map(isoKey => {
                        const activeStatus = localChar.iso.estadoIsoPorNorma?.[isoKey] || localChar.iso.estadoActualIso || 'NO_IMPLEMENTADO';
                        return (
                          <div key={isoKey} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <span className="text-xs font-bold text-purple-900 block">
                              {isoNameLabels[isoKey] || isoKey}
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                              {statusOptions.map(statusOpt => {
                                const isSelected = activeStatus === statusOpt.id;
                                return (
                                  <button
                                    key={statusOpt.id}
                                    type="button"
                                    onClick={() => {
                                      handleUpdate(prev => {
                                        const prevMap = prev.iso.estadoIsoPorNorma || {};
                                        const newMap = { ...prevMap, [isoKey]: statusOpt.id };
                                        return {
                                          ...prev,
                                          iso: {
                                            ...prev.iso,
                                            estadoActualIso: statusOpt.id,
                                            estadoIsoPorNorma: newMap,
                                            estaCertificada: Object.values(newMap).some(s => s === 'CERTIFICADO'),
                                            estaImplementandoAlgunaNorma: Object.values(newMap).some(s => s === 'EN_PROCESO')
                                          }
                                        };
                                      });
                                    }}
                                    className={`p-2 rounded-lg text-[11px] font-semibold text-left transition-all cursor-pointer border flex items-center justify-between gap-1.5 ${
                                      isSelected
                                        ? 'bg-purple-100/90 border-purple-600 text-purple-950 font-bold shadow-xs ring-2 ring-purple-500/20'
                                        : 'bg-white hover:bg-purple-50/60 text-slate-700 border-slate-200 hover:border-purple-300'
                                    }`}
                                  >
                                    <span>{statusOpt.label}</span>
                                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                      isSelected ? 'bg-purple-600 border-purple-600 text-white' : 'border-slate-300 bg-white'
                                    }`}>
                                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* ISO Pregunta 3: Qué servicio requiere */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    3. ¿Qué servicio requiere para los sistemas de gestión seleccionados?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Selecciona uno o varios servicios según las necesidades de tu empresa:
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {[
                    { id: 'IMPLEMENTACION', label: 'Implementación desde cero' },
                    { id: 'MANTENIMIENTO', label: 'Mantenimiento y mejora continua' },
                    { id: 'AUDITORIA', label: 'Auditoría interna de certificación' },
                    { id: 'PREPARACION_CERT', label: 'Preparación para la certificación' },
                    { id: 'INTEGRACION', label: 'Integración tri-norma (SGI)' },
                    { id: 'ASESORIA', label: 'Asesoría o acompañamiento puntual' }
                  ].map(srv => {
                    const servicesList = localChar.iso.serviciosIsoRequeridos || [];
                    const isSelected = servicesList.includes(srv.id as any);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          handleUpdate(prev => {
                            const list = prev.iso.serviciosIsoRequeridos || [];
                            const updated = list.includes(srv.id as any)
                              ? list.filter(x => x !== srv.id)
                              : [...list, srv.id as any];
                            return {
                              ...prev,
                              iso: {
                                ...prev.iso,
                                serviciosIsoRequeridos: updated
                              }
                            };
                          });
                        }}
                        className={`p-2.5 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between text-left ${
                          isSelected
                            ? 'bg-purple-50/90 border-purple-600 text-purple-950 font-bold shadow-xs ring-2 ring-purple-500/20'
                            : 'bg-slate-50 hover:bg-purple-50/60 text-slate-700 border-slate-200 hover:border-purple-300'
                        }`}
                      >
                        <span className="text-[11px] leading-snug">{srv.label}</span>
                        <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ml-2 ${
                          isSelected ? 'bg-purple-600 border-purple-600 text-white' : 'border-slate-300 bg-white'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          PASO 3: GESTIÓN ACTUAL Y PROPUESTA DE COTIZACIÓN
          - Módulos sugeridos según respuestas y normativas
          - Elección de módulos (uno, dos o todos)
          - Solo software vs Software + Tercerización de sistemas (cobro por sistema)
          - Banner Asesoría Virtual 20 min con botón WP
          - Pasarela de pago / Aprovisionamiento personalizado automático
      ============================================================== */}
      {currentStep === 3 && (
        <div className="space-y-6 bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs animate-in fade-in duration-200">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 inline-block mb-1.5">
              Paso 3 de 3 · Gestión Actual y Propuesta de Cotización
            </span>
            <h3 className="text-lg font-black text-slate-900">
              Módulos Sugeridos, Modalidad de Servicio e Inversión
            </h3>
            <p className="text-xs text-slate-500">
              A partir de las respuestas registradas en los pasos anteriores, AGAE identifica la aplicabilidad normativa obligatoria y te propone la configuración óptima.
            </p>
          </div>

          {/* 1. MÓDULOS SUGERIDOS POR EL MOTOR NORMATIVO */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  1. Módulos que aplican según tus respuestas (Selecciona los que deseas contratar)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Puedes contratar uno, dos o todos los módulos según las necesidades de tu empresa.
                </p>
              </div>
              <span className="text-[11px] text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 self-start sm:self-auto">
                {selectedModulesToBuy.length} módulo(s) seleccionado(s)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* SG-SST */}
              <div
                onClick={() => toggleModule('SST')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                  selectedModulesToBuy.includes('SST')
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                  selectedModulesToBuy.includes('SST') ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                }`}>
                  {selectedModulesToBuy.includes('SST') && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">SG-SST (Seguridad y Salud en el Trabajo)</span>
                    <span className="text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                      Obligatorio ({sstExplanation.count} Est.)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Resolución 0312 de 2019 y Decreto 1072 de 2015. Matriz GTC 45, investigación ATEL, comités y auditoría de estándares mínimos.
                  </p>
                </div>
              </div>

              {/* Gestión Ambiental */}
              <div
                onClick={() => toggleModule('ENVIRONMENTAL')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                  selectedModulesToBuy.includes('ENVIRONMENTAL')
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                  selectedModulesToBuy.includes('ENVIRONMENTAL') ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                }`}>
                  {selectedModulesToBuy.includes('ENVIRONMENTAL') && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">Gestión Ambiental & Sostenibilidad</span>
                    <span className="text-[10px] font-black uppercase bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded">
                      PGIRS / PGIRASA
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Decreto 1076 de 2015 y Res. 591 de 2024. Trazabilidad de residuos ordinarios y RESPEL con gestores, vertimientos y calculadora GEI.
                  </p>
                </div>
              </div>

              {/* Seguridad Vial PESV */}
              <div
                onClick={() => toggleModule('PESV')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                  selectedModulesToBuy.includes('PESV')
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                  selectedModulesToBuy.includes('PESV') ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                }`}>
                  {selectedModulesToBuy.includes('PESV') && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">Seguridad Vial (PESV)</span>
                    <span className="text-[10px] font-black uppercase bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded">
                      Res. 40595 · Nivel {pesvExplanation.level}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Plan Estratégico de Seguridad Vial. Registro de conductores, inspecciones preoperacionales QR, mantenimiento de flota y siniestralidad.
                  </p>
                </div>
              </div>

              {/* Sistemas ISO */}
              <div
                onClick={() => toggleModule('ISO_9001')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                  selectedModulesToBuy.some(m => ['ISO_9001', 'ISO_14001', 'ISO_45001'].includes(m))
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                  selectedModulesToBuy.some(m => ['ISO_9001', 'ISO_14001', 'ISO_45001'].includes(m)) ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                }`}>
                  {selectedModulesToBuy.some(m => ['ISO_9001', 'ISO_14001', 'ISO_45001'].includes(m)) && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">Sistemas de Gestión ISO</span>
                    <span className="text-[10px] font-black uppercase bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded">
                      9001 / 14001 / 45001
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Estructura HLS integrada. Gestión documental unificada, auditorías internas, mapa de procesos y acciones de mejora.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. MODALIDAD DE SERVICIO: SOLO SOFTWARE VS SOFTWARE + TERCERIZACIÓN */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                2. ¿Deseas Solo Software o Software más Tercerización / Acompañamiento?
              </h4>
              <p className="text-[11px] text-slate-500">
                Si eliges Software + Tercerización, el costo se calcula considerando el acompañamiento por cada sistema tercerizado (SST, Vial, Ambiental o ISO).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Opción A: Solo Software */}
              <div
                onClick={() => setServiceModality('SOLO_SOFTWARE')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                  serviceModality === 'SOLO_SOFTWARE'
                    ? 'border-emerald-600 bg-emerald-50/60 shadow-xs ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 ${
                  serviceModality === 'SOLO_SOFTWARE' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                }`}>
                  {serviceModality === 'SOLO_SOFTWARE' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-900">Solo Software (Licenciamiento SaaS)</span>
                    <span className="text-[9px] font-bold uppercase bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded">Desde $250.000 + IVA</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Tarifa fija mensual desde <strong>$250.000 COP/mes + IVA</strong> para microempresa (1-10 trab.) y según tamaño. <strong>Entre más módulos actives, más económico</strong> (hasta 30% OFF por paquete).
                  </p>
                </div>
              </div>

              {/* Opción B: Software + Tercerización */}
              <div
                onClick={() => setServiceModality('SOFTWARE_TERCERIZACION')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                  serviceModality === 'SOFTWARE_TERCERIZACION'
                    ? 'border-emerald-600 bg-emerald-50/60 shadow-xs ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 ${
                  serviceModality === 'SOFTWARE_TERCERIZACION' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                }`}>
                  {serviceModality === 'SOFTWARE_TERCERIZACION' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-900">Software + Tercerización / Acompañamiento Presencial</span>
                    <span className="text-[9px] font-black uppercase bg-emerald-600 text-white px-1.5 py-0.2 rounded">Recomendado</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Visitas presenciales en planta por consultor HSEQ con licencia ({pricingEstimate.hours} horas/mes) + <strong>Software Cloud AGAE bonificado al 100%</strong> (Riesgo IV/V &gt;50 trab. se cotizan a la medida con asesor).
                  </p>
                </div>
              </div>
            </div>

            {/* Selector de Sistemas Tercerizados si eligió Software + Tercerización */}
            {serviceModality === 'SOFTWARE_TERCERIZACION' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 animate-in fade-in">
                <span className="text-xs font-bold text-slate-800 block">
                  Alcance del Acompañamiento Técnico Presencial:
                </span>
                <p className="text-[11px] text-slate-500">
                  La tarifa mensual consolidada incluye {pricingEstimate.hours} horas presenciales ({pricingEstimate.visitsLabel}) y la plataforma cloud AGAE bonificada al 100%. Selecciona los sistemas a tercerizar:
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  {[
                    { id: 'SST' as ServiceOptionId, label: 'Tercerización SG-SST', tag: 'Licencia SST' },
                    { id: 'PESV' as ServiceOptionId, label: 'Tercerización Vial (PESV)', tag: 'Res. 40595' },
                    { id: 'AMBIENTAL' as ServiceOptionId, label: 'Tercerización Ambiental', tag: 'PGIRS' },
                    { id: 'ISO' as ServiceOptionId, label: 'Acompañamiento ISO', tag: 'Auditoría' }
                  ].map(sys => {
                    const isChecked = outsourcedSystems.includes(sys.id);
                    return (
                      <label
                        key={sys.id}
                        className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
                          isChecked ? 'bg-white border-emerald-500 shadow-2xs font-bold text-emerald-950' : 'bg-white/60 border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleOutsourcedSystem(sys.id)}
                          className="rounded text-emerald-600"
                        />
                        <div className="min-w-0">
                          <span className="block truncate text-[11px]">{sys.label}</span>
                          <span className="text-[9px] text-slate-400 block">{sys.tag}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. BANNER OBLIGATORIO DE ASESORÍA PERSONALIZADA VIRTUAL DE 20 MIN */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-teal-50 via-emerald-50 to-teal-50 border-2 border-emerald-300 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded inline-block">
                  Asesoría Virtual Gratuita · 20 Minutos
                </span>
                <h4 className="text-sm font-black text-slate-900 leading-snug">
                  ¿Tienes dudas o requieres asesoría personalizada?
                </h4>
                <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                  No dudes en escribirnos: uno de nuestros asesores HSEQ te brindará una <strong>asesoría personalizada virtual de 20 min</strong> para validar el alcance técnico de tu cotización.
                </p>
              </div>
            </div>

            <a
              href={whatsappLink(
                pricingEstimate.requiresCustomAdvisorQuote && serviceModality === 'SOFTWARE_TERCERIZACION'
                  ? `Hola AGAE SOLUTIONS, completé la caracterización para mi empresa ${localChar.identification.razonSocial || '(Sin razón social)'} (NIT: ${localChar.identification.nit || 'Pendiente'}, ${localChar.size.totalTrabajadores} trabajadores, Riesgo ${localChar.sst.claseRiesgoArl}). Al ser una empresa Riesgo IV/V con más de 50 trabajadores, solicito contactar a un asesor HSEQ para una propuesta técnica y económica a la medida.`
                  : `Hola AGAE SOLUTIONS, completé la caracterización para mi empresa ${localChar.identification.razonSocial || '(Sin razón social)'} (NIT: ${localChar.identification.nit || 'Pendiente'}). Deseo solicitar la ASESORÍA PERSONALIZADA VIRTUAL DE 20 MIN con un asesor HSEQ para revisar la propuesta de cotización de $${pricingEstimate.totalMonthly.toLocaleString('es-CO')} COP/mes + IVA (${serviceModality === 'SOFTWARE_TERCERIZACION' ? `${pricingEstimate.hours}h visitas presenciales + Software incluido` : `${pricingEstimate.modulesCount} módulos Solo Software`}).`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-[#128c7e] hover:bg-[#0e7467] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0"
            >
              <WhatsAppIcon className="w-4 h-4 text-white" />
              <span>Solicítala Aquí por WhatsApp</span>
            </a>
          </div>

          {/* 4. TARJETA DE COTIZACIÓN PRELIMINAR DINÁMICA */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-emerald-400" />
                  <h4 className="text-base font-black text-white">
                    Propuesta Económica Consolidada AGAE INTEGRAL 360+
                  </h4>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Estimación basada en {localChar.size.totalTrabajadores} trabajadores, Riesgo {localChar.sst.claseRiesgoArl}, {selectedModulesToBuy.length} módulo(s) y modalidad {serviceModality === 'SOFTWARE_TERCERIZACION' ? 'Software + Tercerización' : 'Solo Software'}.
                </p>
              </div>

              {/* Monto Consolidado o Remisión a Asesor */}
              {pricingEstimate.requiresCustomAdvisorQuote && serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                <div className="text-left sm:text-right shrink-0 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 px-4 py-2.5 rounded-xl border border-amber-400/40">
                  <span className="text-[10px] font-black text-amber-300 uppercase tracking-wider block">
                    Cotización Especializada a la Medida
                  </span>
                  <span className="text-lg sm:text-xl font-black text-white block mt-0.5">
                    Remisión a Asesor HSEQ
                  </span>
                  <span className="inline-block mt-1 text-[10px] font-bold text-amber-200 bg-amber-500/30 px-2 py-0.5 rounded border border-amber-400/40">
                    Riesgo {['I','II','III','IV','V'][(localChar.sst.claseRiesgoArl || 4) - 1]} (&gt; 50 trabajadores)
                  </span>
                </div>
              ) : (
                <div className="text-left sm:text-right shrink-0 bg-white/10 px-4 py-2.5 rounded-xl border border-white/10">
                  <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider block">
                    Inversión Mensual Consolidada
                  </span>
                  <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                    ${pricingEstimate.totalMonthly.toLocaleString('es-CO')}{' '}
                    <span className="text-xs font-semibold text-emerald-300">COP/mes + IVA</span>
                  </span>
                  {serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                    <span className="block mt-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-400/30">
                      ✨ {pricingEstimate.hours}h Presenciales · Software Cloud AGAE 100% Incluido
                    </span>
                  ) : (
                    <div className="mt-1 space-y-0.5">
                      <span className="block text-[10px] text-slate-300">
                        {pricingEstimate.sizeCategory} · {pricingEstimate.modulesCount} módulo(s) (${pricingEstimate.soloSoftwarePerModuleEffective.toLocaleString('es-CO')}/mod)
                      </span>
                      {pricingEstimate.discountPercent > 0 && (
                        <span className="inline-block text-[10px] font-black text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-400/30">
                          🔥 Descuento multi-módulo ({pricingEstimate.discountPercent}% OFF): -${pricingEstimate.softwareDiscount.toLocaleString('es-CO')} COP
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Banner específico si es Riesgo IV/V > 50 trabajadores */}
            {pricingEstimate.requiresCustomAdvisorQuote && serviceModality === 'SOFTWARE_TERCERIZACION' && (
              <div className="p-4 rounded-xl bg-amber-500/15 border-2 border-amber-400/40 text-amber-100 text-xs space-y-2 animate-in fade-in">
                <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>Atención Especial: Empresa de Alta Complejidad HSEQ (Riesgo IV/V y &gt;50 Trabajadores)</span>
                </div>
                <p className="leading-relaxed text-[11.5px] text-amber-100/90">
                  Por pertenecer a <strong>Clase de Riesgo {['I','II','III','IV','V'][(localChar.sst.claseRiesgoArl || 4) - 1]} con {localChar.size.totalTrabajadores} trabajadores</strong>, la normatividad colombiana (Resolución 0312 de 2019, Art. 16) exige el cumplimiento integral de los <strong>60 Estándares Mínimos</strong> y la dirección técnica presencial de un <strong>Especialista en Gerencia de la SST con Licencia vigente</strong>.
                </p>
                <p className="leading-relaxed text-[11.5px] text-amber-200">
                  Para estructurar una propuesta económica y operativa que responda exactamente a tus sedes, riesgos críticos y turnos de trabajo, <strong>debes remitirte directamente a nuestro asesor HSEQ asignado</strong>.
                </p>
                <div className="pt-1">
                  <a
                    href={whatsappLink(
                      `Hola AGAE SOLUTIONS, completé la caracterización para mi empresa ${localChar.identification.razonSocial || '(Sin razón social)'} (NIT: ${localChar.identification.nit || 'Pendiente'}, ${localChar.size.totalTrabajadores} trabajadores, Riesgo ${localChar.sst.claseRiesgoArl}). Al ser Riesgo IV/V con más de 50 trabajadores, solicito contactar a un asesor HSEQ para concertar la propuesta a la medida.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-colors cursor-pointer shadow-md"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-slate-950" />
                    <span>Contactar Asesor HSEQ para Propuesta a la Medida</span>
                  </a>
                </div>
              </div>
            )}

            {/* Toggle de desglose interno transparente */}
            <div className="text-xs">
              <button
                type="button"
                onClick={() => setShowPricingDetails(!showPricingDetails)}
                className="text-emerald-300 hover:text-white font-bold underline flex items-center gap-1 cursor-pointer"
              >
                <span>{showPricingDetails ? 'Ocultar desglose detallado' : 'Ver desglose interno de programación'}</span>
              </button>

              {showPricingDetails && (
                <div className="mt-3 p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2.5 animate-in fade-in text-xs">
                  {pricingEstimate.requiresCustomAdvisorQuote && serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                    <div className="space-y-2 text-slate-300">
                      <div className="flex justify-between items-center text-xs">
                        <span>Horas sugeridas de acompañamiento técnico especializado:</span>
                        <span className="font-mono font-bold text-amber-300">64+ horas presenciales / mes</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span>Perfil profesional legal obligatorio:</span>
                        <span className="font-mono font-bold text-white">Especialista en SST con Licencia Vigente</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px]">
                        <strong>Condición Comercial:</strong> La tarifa final mensual se formula en mesa técnica con el cliente, según número de sedes, centros de costo y matriz de criticidad GTC 45.
                      </div>
                    </div>
                  ) : serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-slate-300">
                        <span>Horas visitas presenciales tercerización ({pricingEstimate.hours}h × ${pricingEstimate.hourlyRate.toLocaleString('es-CO')}/h):</span>
                        <span className="font-mono font-bold text-white">${pricingEstimate.outsourcingHoursCost.toLocaleString('es-CO')} COP</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-300">
                        <span>Costo interno del software:</span>
                        <span className="font-mono font-bold text-white">${pricingEstimate.softwareCost.toLocaleString('es-CO')} COP</span>
                      </div>
                      <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] flex items-center justify-between">
                        <span>Presentación al cliente:</span>
                        <span className="font-bold">Software bonificado al 100% (incluido con la tercerización)</span>
                      </div>
                      {pricingEstimate.extraOutsourcingCost > 0 && (
                        <div className="pt-2 border-t border-white/10 space-y-1">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                            Sistemas adicionales tercerizados:
                          </span>
                          {pricingEstimate.extraOutsourcingBreakdown.map(item => (
                            <div key={item.system} className="flex justify-between text-slate-300 text-xs">
                              <span>{item.system}:</span>
                              <span className="font-mono font-bold text-white">${item.costCop.toLocaleString('es-CO')} COP</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="pt-2 border-t border-white/15 flex justify-between font-bold text-white text-sm">
                        <span>Monto Consolidado Facturable al Cliente:</span>
                        <span className="font-mono text-emerald-400">${pricingEstimate.totalMonthly.toLocaleString('es-CO')} COP/mes + IVA</span>
                      </div>
                      <div className="flex justify-between text-slate-400 text-[11px]">
                        <span>IVA estimado (19%):</span>
                        <span className="font-mono">${pricingEstimate.ivaCop.toLocaleString('es-CO')} COP</span>
                      </div>
                      <div className="flex justify-between text-slate-300 text-xs font-semibold">
                        <span>Total con IVA:</span>
                        <span className="font-mono">${pricingEstimate.totalWithIva.toLocaleString('es-CO')} COP/mes</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex justify-between text-slate-300 text-xs">
                        <span>Tarifa fija base ({pricingEstimate.sizeCategory}):</span>
                        <span className="font-mono font-bold text-white">${pricingEstimate.softwareBasePerModule.toLocaleString('es-CO')} COP / módulo</span>
                      </div>
                      <div className="flex justify-between text-slate-300 text-xs">
                        <span>Subtotal ({pricingEstimate.modulesCount} módulos seleccionados):</span>
                        <span className="font-mono font-bold text-white">${pricingEstimate.softwareSubtotal.toLocaleString('es-CO')} COP</span>
                      </div>
                      {pricingEstimate.discountPercent > 0 && (
                        <div className="flex justify-between text-emerald-400 text-xs">
                          <span>Descuento paquete multi-módulo ({pricingEstimate.discountPercent}% OFF):</span>
                          <span className="font-mono">-${pricingEstimate.softwareDiscount.toLocaleString('es-CO')} COP</span>
                        </div>
                      )}
                      <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] flex items-center justify-between">
                        <span>Costo efectivo por módulo contratado:</span>
                        <span className="font-mono font-bold">${pricingEstimate.soloSoftwarePerModuleEffective.toLocaleString('es-CO')} COP/módulo + IVA</span>
                      </div>
                      <div className="pt-2 border-t border-white/15 flex justify-between font-bold text-white text-sm">
                        <span>Monto Total a Facturar:</span>
                        <span className="font-mono text-emerald-400">${pricingEstimate.totalMonthly.toLocaleString('es-CO')} COP/mes + IVA</span>
                      </div>
                      <div className="flex justify-between text-slate-400 text-[11px]">
                        <span>IVA estimado (19%):</span>
                        <span className="font-mono">${pricingEstimate.ivaCop.toLocaleString('es-CO')} COP</span>
                      </div>
                      <div className="flex justify-between text-slate-300 text-xs font-semibold">
                        <span>Total con IVA:</span>
                        <span className="font-mono">${pricingEstimate.totalWithIva.toLocaleString('es-CO')} COP/mes</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Requisitos Normativos Identificados */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2 bg-white/5 p-3.5 rounded-xl border border-white/5">
                <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                  Requisitos Normativos Clave Identificados:
                </span>
                <ul className="space-y-1.5 text-slate-300 text-[11px]">
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span><strong>SG-SST (Dec. 1072/15):</strong> {sstExplanation.count} Estándares Mínimos obligatorios ({sstExplanation.article}).</span>
                  </li>
                  {selectedModulesToBuy.includes('PESV') && (
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span><strong>Seguridad Vial (Res. 40595/22):</strong> Aplica Nivel {pesvExplanation.level} ({pesvExplanation.level === 'AVANZADO' ? '24' : pesvExplanation.level === 'ESTANDAR' ? '20' : '12'} pasos metodológicos).</span>
                    </li>
                  )}
                  {selectedModulesToBuy.includes('ENVIRONMENTAL') && (
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span><strong>Gestión Ambiental (Dec. 1076/15):</strong> Registro PGIRS y control de certificados con gestores autorizados.</span>
                    </li>
                  )}
                  {localChar.highRisk.trabajoAlturas && (
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span><strong>Trabajo en Alturas (Res. 4272/21):</strong> Coordinador de alturas y equipos certificados obligatorios.</span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="space-y-2 bg-white/5 p-3.5 rounded-xl border border-white/5">
                <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                  Entregables y Alcance de la Configuración:
                </span>
                <ul className="space-y-1.5 text-slate-300 text-[11px]">
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>Acceso a la plataforma web AGAE SOLUTIONS personalizada con tu razón social y CIIU.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>Módulos activos: <strong>{selectedModulesToBuy.join(' + ')}</strong>.</span>
                  </li>
                  {pricingEstimate.requiresCustomAdvisorQuote && serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                    <>
                      <li className="flex items-start gap-1.5">
                        <span className="text-amber-400 font-bold">★</span>
                        <span className="text-amber-200">
                          <strong>Acompañamiento HSEQ Especializado:</strong> Especialista con Licencia SST asignado para concertar visitas presenciales y cronograma a la medida.
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span className="text-emerald-300 font-medium">
                          <strong>Software Cloud AGAE SOLUTIONS incluido sin costo adicional</strong> (100% bonificado en la propuesta integral).
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span>Blindaje jurídico total bajo los 60 Estándares Mínimos obligatorios.</span>
                      </li>
                    </>
                  ) : serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                    <>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span>
                          <strong>{pricingEstimate.hours} Horas presenciales de tercerización al mes</strong> en sede ({pricingEstimate.visitsLabel}) con especialista HSEQ con licencia vigente.
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span className="text-emerald-300 font-medium">
                          <strong>Software Cloud AGAE SOLUTIONS incluido sin costo adicional</strong> (100% bonificado al contratar tercerización).
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span>Modalidad servicios profesionales: <strong>0% pasivo laboral ni cargas prestacionales</strong>.</span>
                      </li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span>Modalidad: <strong>Solo Software SaaS (Autogestión en la nube)</strong>.</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span>{pricingEstimate.modulesCount} Módulo(s) activo(s) con descuento multi-módulo aplicado ({pricingEstimate.discountPercent}% OFF).</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span>Actualizaciones normativas automáticas, soporte técnico y copias de seguridad continuas.</span>
                      </li>
                    </>
                  )}
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>Menú lateral transversal interconectado con trazabilidad compartida.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* 5. AVISO OBLIGATORIO: VALOR ESTIMADO & CONTACTA UN ASESOR EN TODOS LOS CASOS */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-amber-500/15 border border-amber-400/35 text-amber-100 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 shadow-xs">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[11px] text-amber-100">
                  <strong className="text-amber-300 font-bold">Nota importante:</strong> Este valor es un <strong>estimado preliminar</strong> y puede variar si la organización cuenta con un <strong>riesgo adicional no identificado en la caracterización</strong> (ej. trabajos de alto riesgo no declarados, manipulación de sustancias químicas especiales, turnos rotativos continuos o sedes fuera del perímetro urbano).
                </p>
              </div>
              <a
                href={whatsappLink(
                  `Hola AGAE SOLUTIONS, deseo contactar a un asesor para validar el estimado de cotización de mi empresa ${localChar.identification.razonSocial || '(Sin razón social)'} (NIT: ${localChar.identification.nit || 'Pendiente'}, ${localChar.size.totalTrabajadores} trabajadores, Riesgo ${localChar.sst.claseRiesgoArl}). Deseamos validar si aplican riesgos adicionales no identificados o condiciones particulares.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
              >
                <PhoneCall className="w-3.5 h-3.5 text-slate-950" />
                <span>Contactar un Asesor</span>
              </a>
            </div>

            {/* Remisión de Credenciales al Correo Registrado */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-900 border border-emerald-500/30 text-white text-xs space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5 text-emerald-400">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  <span>Entrega de Credenciales Oficiales de Acceso</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/40">
                  Activación Inmediata
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Una vez adquieras el servicio, el enlace a tu entorno cloud exclusivo, tu usuario corporativo (<strong>admin.{normalizeNitBase(localChar.identification.nit || '') || 'NIT'}</strong>) y tu clave temporal se remitirán directamente al correo que registres a continuación:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Nombre del Gerente General / Representante Legal:</label>
                  <input
                    type="text"
                    placeholder="Ej. Juan Carlos Silva Rincón"
                    value={localChar.identification.representanteLegal || ''}
                    onChange={e => handleUpdate(prev => ({
                      ...prev,
                      identification: { ...prev.identification, representanteLegal: e.target.value }
                    }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Correo Electrónico para Remisión de Credenciales:</label>
                  <input
                    type="email"
                    placeholder="Ej. gerencia@miempresa.com"
                    value={localChar.identification.emailContacto || ''}
                    onChange={e => handleUpdate(prev => ({
                      ...prev,
                      identification: { ...prev.identification, emailContacto: e.target.value }
                    }))}
                    className={`w-full px-3 py-1.5 rounded-lg bg-slate-800 border text-xs text-white placeholder-slate-500 outline-none ${
                      emailConflictError ? 'border-rose-500 focus:border-rose-400' : 'border-slate-700 focus:border-emerald-500'
                    }`}
                  />
                </div>
              </div>
              {emailConflictError && (
                <div className="mt-2 p-2.5 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[11px] font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{emailConflictError}</span>
                </div>
              )}
            </div>

            {/* Botones de Acción de Cotización & Pasarela de Pagos */}
            <div className="pt-1 flex flex-col sm:flex-row items-center gap-3">
              {pricingEstimate.requiresCustomAdvisorQuote && serviceModality === 'SOFTWARE_TERCERIZACION' ? (
                <a
                  href={whatsappLink(
                    `Hola AGAE SOLUTIONS, completé la caracterización para mi empresa ${localChar.identification.razonSocial || '(Sin razón social)'} (NIT: ${localChar.identification.nit || 'Pendiente'}, ${localChar.size.totalTrabajadores} trabajadores, Riesgo ${localChar.sst.claseRiesgoArl}). Al ser Riesgo IV/V con más de 50 trabajadores, solicito un asesor HSEQ para una propuesta técnica y económica a la medida.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:flex-1 py-3.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4 text-slate-950" />
                  <span>Remitirse a un Asesor HSEQ / Cotización a la Medida</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    const check = await verifyAccountAvailability(
                      localChar.identification.emailContacto,
                      localChar.identification.nit,
                      localChar.identification.razonSocial
                    );
                    if (!check.available) {
                      const msg = check.error || 'Este correo electrónico ya está siendo utilizado por otro usuario o empresa.';
                      setEmailConflictError(msg);
                      showNotification(msg, 'warning');
                      return;
                    }
                    updateCharacterization(localChar);
                    updateQuoteState({
                      serviceModality,
                      selectedModules: selectedModulesToBuy,
                      outsourcedSystems,
                      billingCycle: 'MENSUAL',
                      characterizationSnapshot: localChar
                    });
                    applyCharacterizationToPlatform(selectedModulesToBuy, localChar);
                    setIsCheckoutModalOpen(true);
                  }}
                  className="w-full sm:flex-1 py-3.5 px-4 rounded-xl bg-[#00c389] hover:bg-[#00b07b] text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-[#00c389]/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Pagar en Línea con Wompi / Contratar</span>
                </button>
              )}

              {/* Botón Ver Demo -> WhatsApp con Administrador */}
              <a
                href={whatsappLink(
                  `Hola AGAE SOLUTIONS, quiero solicitar una demo personalizada para ${localChar.identification.razonSocial || 'mi empresa'} (${localChar.size.totalTrabajadores || 1} trabajadores) y hablar con el administrador.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto py-3.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold text-xs border border-white/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Demo</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          PIE DE NAVEGACIÓN ENTRE PASOS (1, 2, 3)
      ============================================================== */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-3">
        {/* Botón Atrás */}
        {currentStep === 1 ? (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
            title="Volver a la página principal"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-700" />
            <span>Volver a la página principal</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveWizardStep(currentStep - 1)}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
            <span>Paso Anterior (0{currentStep - 1})</span>
          </button>
        )}

        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span>Paso {currentStep} de 3:</span>
          <span className="font-bold text-slate-800">{stepsList[currentStep - 1].label}</span>
        </div>

        {/* Botón Siguiente / Finalizar */}
        {currentStep < 3 ? (
          <button
            type="button"
            onClick={async () => {
              if (currentStep === 1 && localChar.identification.emailContacto) {
                const check = await verifyAccountAvailability(
                  localChar.identification.emailContacto,
                  localChar.identification.nit,
                  localChar.identification.razonSocial
                );
                if (!check.available) {
                  const msg = check.error || 'Este correo electrónico ya está utilizado por otro usuario.';
                  setEmailConflictError(msg);
                  showNotification(msg, 'warning');
                  return;
                }
              }
              setActiveWizardStep(currentStep + 1);
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-emerald-600/25 transition-all cursor-pointer"
          >
            <span>Siguiente Paso (0{currentStep + 1})</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinalizeAndActivate}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-emerald-600/25 transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Finalizar y Activar Plataforma</span>
          </button>
        )}
      </div>

    </div>
  );
};
