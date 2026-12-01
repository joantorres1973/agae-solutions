'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  HardHat,
  ImagePlus,
  Layers,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X
} from 'lucide-react';
import { useApp } from '@/lib/store';
import {
  EppBodyZone,
  EppCatalogCategory,
  EppCatalogItem,
  EppMatrixDefinition,
  SmartRoleEppMatrix
} from '@/types/prevention-controls';
import { exportGeneralEppMatrixExcel, EppDocumentExportMeta } from '@/lib/export-epp-excel';
import { exportGeneralEppMatrixPdf } from '@/lib/export-epp-pdf';

const CATEGORY_LABELS: Record<EppCatalogCategory, string> = {
  CABEZA: 'Protección de cabeza',
  OJOS_Y_ROSTRO: 'Protección visual y facial',
  AUDICION: 'Protección auditiva',
  RESPIRATORIA: 'Protección respiratoria',
  MANOS_Y_BRAZOS: 'Protección de manos y brazos',
  PIES_Y_PIERNAS: 'Protección de pies y piernas',
  CORPORAL: 'Protección corporal',
  ALTURAS: 'Protección contra caídas',
  OTROS: 'Otros elementos configurables'
};

const CATEGORY_TO_BODY_ZONE: Record<EppCatalogCategory, EppBodyZone> = {
  CABEZA: 'CABEZA',
  OJOS_Y_ROSTRO: 'OJOS_Y_ROSTRO',
  AUDICION: 'AUDICION',
  RESPIRATORIA: 'RESPIRATORIA',
  MANOS_Y_BRAZOS: 'MANOS_Y_BRAZOS',
  PIES_Y_PIERNAS: 'PIES_Y_PIERNAS',
  CORPORAL: 'CUERPO_ENTERO_ALTURAS',
  ALTURAS: 'CUERPO_ENTERO_ALTURAS',
  OTROS: 'CUERPO_ENTERO_ALTURAS'
};

const INITIAL_EPP_CATALOG: EppCatalogItem[] = [
  { id: 'cat-01', code: 'EPP-CAB-01', name: 'Casco de seguridad industrial', category: 'CABEZA', bodyZone: 'CABEZA', bodyPartProtected: 'Cabeza / Cráneo', isActive: true },
  { id: 'cat-02', code: 'EPP-CAB-02', name: 'Casco de seguridad con barbuquejo (Alturas)', category: 'CABEZA', bodyZone: 'CABEZA', bodyPartProtected: 'Cabeza / Cráneo', isActive: true },
  { id: 'cat-03', code: 'EPP-VIS-01', name: 'Gafas de seguridad con filtro UV / antiempañantes', category: 'OJOS_Y_ROSTRO', bodyZone: 'OJOS_Y_ROSTRO', bodyPartProtected: 'Ojos', isActive: true },
  { id: 'cat-04', code: 'EPP-VIS-02', name: 'Monogafas de seguridad ventilación indirecta', category: 'OJOS_Y_ROSTRO', bodyZone: 'OJOS_Y_ROSTRO', bodyPartProtected: 'Ojos', isActive: true },
  { id: 'cat-05', code: 'EPP-VIS-03', name: 'Careta de protección facial / visor', category: 'OJOS_Y_ROSTRO', bodyZone: 'OJOS_Y_ROSTRO', bodyPartProtected: 'Rostro y ojos', isActive: true },
  { id: 'cat-06', code: 'EPP-AUD-01', name: 'Tapones auditivos de inserción', category: 'AUDICION', bodyZone: 'AUDICION', bodyPartProtected: 'Oídos', isActive: true },
  { id: 'cat-07', code: 'EPP-AUD-02', name: 'Orejeras de protección auditiva tipo copa', category: 'AUDICION', bodyZone: 'AUDICION', bodyPartProtected: 'Oídos', isActive: true },
  { id: 'cat-08', code: 'EPP-RES-01', name: 'Mascarilla respiratoria particulada N95 / FFP2', category: 'RESPIRATORIA', bodyZone: 'RESPIRATORIA', bodyPartProtected: 'Vías respiratorias', isActive: true },
  { id: 'cat-09', code: 'EPP-RES-02', name: 'Respirador media cara con filtros/cartuchos', category: 'RESPIRATORIA', bodyZone: 'RESPIRATORIA', bodyPartProtected: 'Vías respiratorias', isActive: true },
  { id: 'cat-10', code: 'EPP-MAN-01', name: 'Guantes de protección mecánica / anticorte', category: 'MANOS_Y_BRAZOS', bodyZone: 'MANOS_Y_BRAZOS', bodyPartProtected: 'Manos y dedos', isActive: true },
  { id: 'cat-11', code: 'EPP-MAN-02', name: 'Guantes de nitrilo / resistencia química', category: 'MANOS_Y_BRAZOS', bodyZone: 'MANOS_Y_BRAZOS', bodyPartProtected: 'Manos y antebrazos', isActive: true },
  { id: 'cat-12', code: 'EPP-MAN-03', name: 'Guantes dieléctricos aislantes', category: 'MANOS_Y_BRAZOS', bodyZone: 'MANOS_Y_BRAZOS', bodyPartProtected: 'Manos y antebrazos', isActive: true },
  { id: 'cat-13', code: 'EPP-MAN-04', name: 'Mangas de protección térmica / anticorte', category: 'MANOS_Y_BRAZOS', bodyZone: 'MANOS_Y_BRAZOS', bodyPartProtected: 'Brazos y antebrazos', isActive: true },
  { id: 'cat-14', code: 'EPP-PIE-01', name: 'Botas de seguridad con puntera de protección', category: 'PIES_Y_PIERNAS', bodyZone: 'PIES_Y_PIERNAS', bodyPartProtected: 'Pies y dedos', isActive: true },
  { id: 'cat-15', code: 'EPP-PIE-02', name: 'Botas dieléctricas de seguridad', category: 'PIES_Y_PIERNAS', bodyZone: 'PIES_Y_PIERNAS', bodyPartProtected: 'Pies y tobillos', isActive: true },
  { id: 'cat-16', code: 'EPP-PIE-03', name: 'Polainas de protección', category: 'PIES_Y_PIERNAS', bodyZone: 'PIES_Y_PIERNAS', bodyPartProtected: 'Piernas y tobillos', isActive: true },
  { id: 'cat-17', code: 'EPP-COR-01', name: 'Overol industrial de protección', category: 'CORPORAL', bodyZone: 'CUERPO_ENTERO_ALTURAS', bodyPartProtected: 'Torso y extremidades', isActive: true },
  { id: 'cat-18', code: 'EPP-COR-02', name: 'Delantal de protección (PVC / carnaza)', category: 'CORPORAL', bodyZone: 'CUERPO_ENTERO_ALTURAS', bodyPartProtected: 'Torso frontal', isActive: true },
  { id: 'cat-19', code: 'EPP-COR-03', name: 'Chaleco reflectivo de alta visibilidad', category: 'CORPORAL', bodyZone: 'CUERPO_ENTERO_ALTURAS', bodyPartProtected: 'Torso', isActive: true },
  { id: 'cat-20', code: 'EPP-ALT-01', name: 'Arnés de cuerpo entero (protección contra caídas)', category: 'ALTURAS', bodyZone: 'CUERPO_ENTERO_ALTURAS', bodyPartProtected: 'Cuerpo entero', isActive: true },
  { id: 'cat-21', code: 'EPP-ALT-02', name: 'Eslinga con absorbedor de energía / conector', category: 'ALTURAS', bodyZone: 'CUERPO_ENTERO_ALTURAS', bodyPartProtected: 'Sistema anticaídas', isActive: true }
];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error leyendo imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido'));
      img.onload = () => {
        const maxSide = 320;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w > h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result : '');
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, 0.85));
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}

export const EppManualMatrixBuilder: React.FC = () => {
  const {
    organization,
    sstResponsible,
    workers,
    preventionControlsGlobalState,
    saveRoleEppMatrix,
    showNotification
  } = useApp();

  const matrices = preventionControlsGlobalState?.roleEppMatrices || [];
  const storageKeyCatalog = `agae_epp_catalog_${organization?.nit || 'default'}`;
  const storageKeyMeta = `agae_epp_docmeta_${organization?.nit || 'default'}`;

  // 1. Configuración documental de la Matriz
  const [docMeta, setDocMeta] = useState<EppDocumentExportMeta>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(storageKeyMeta);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return {
      companyName: organization?.name || '',
      companyNit: organization?.nit || '',
      elaboratedAt: new Date().toISOString().split('T')[0],
      elaboratedBy: sstResponsible?.fullName || 'Responsable SG-SST',
      reviewedBy: 'Alta Dirección',
      approvedBy: 'Alta Dirección',
      version: 'V001'
    };
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKeyMeta, JSON.stringify(docMeta));
      } catch {
        // ignore
      }
    }
  }, [docMeta, storageKeyMeta]);

  // 2. Catálogo administrable de EPP
  const [catalog, setCatalog] = useState<EppCatalogItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(storageKeyCatalog);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return INITIAL_EPP_CATALOG;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKeyCatalog, JSON.stringify(catalog));
      } catch {
        // ignore
      }
    }
  }, [catalog, storageKeyCatalog]);

  // Cargos únicos desde la Base Maestra de Trabajadores (sin duplicar)
  const masterRoles = useMemo(() => {
    const map = new Map<string, { jobRole: string; area: string; count: number }>();
    (workers || []).forEach(w => {
      if (w.status === 'INACTIVO') return;
      const role = (w.position || '').trim();
      if (!role) return;
      const key = role.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { jobRole: role, area: (w.area || 'Operaciones').trim(), count: 1 });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.jobRole.localeCompare(b.jobRole));
  }, [workers]);

  // Selección de cargo activo para agregar/editar EPP
  const [selectedRoleKey, setSelectedRoleKey] = useState<string>(() => masterRoles[0]?.jobRole || '');
  useEffect(() => {
    if (!selectedRoleKey && masterRoles.length > 0) {
      setSelectedRoleKey(masterRoles[0].jobRole);
    }
  }, [masterRoles, selectedRoleKey]);

  // Formulario de especificaciones de EPP
  const [isEppFormOpen, setIsEppFormOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingMatrixRole, setEditingMatrixRole] = useState<string>('');
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
  const [isOtherManual, setIsOtherManual] = useState(false);

  const [eppName, setEppName] = useState('');
  const [eppCategory, setEppCategory] = useState<EppCatalogCategory>('CABEZA');
  const [bodyPartProtected, setBodyPartProtected] = useState('');
  const [technicalFeatures, setTechnicalFeatures] = useState('');
  const [materialSpecs, setMaterialSpecs] = useState('');
  const [brandOrReference, setBrandOrReference] = useState('');
  const [standardNormativeCert, setStandardNormativeCert] = useState('');
  const [activityUse, setActivityUse] = useState('');
  const [maintenanceCriteria, setMaintenanceCriteria] = useState('');
  const [observations, setObservations] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modal administrar catálogo
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatCategory, setNewCatCategory] = useState<EppCatalogCategory>('OTROS');
  const [newCatBodyPart, setNewCatBodyPart] = useState('');

  // Modal duplicar cargo
  const [duplicateSourceMatrix, setDuplicateSourceMatrix] = useState<SmartRoleEppMatrix | null>(null);
  const [duplicateTargetRole, setDuplicateTargetRole] = useState('');

  const resetEppForm = (roleName?: string) => {
    setEditingItemId(null);
    setEditingMatrixRole(roleName || selectedRoleKey);
    setSelectedCatalogId('');
    setIsOtherManual(false);
    setEppName('');
    setEppCategory('CABEZA');
    setBodyPartProtected('');
    setTechnicalFeatures('');
    setMaterialSpecs('');
    setBrandOrReference('');
    setStandardNormativeCert('');
    setActivityUse('');
    setMaintenanceCriteria('');
    setObservations('');
    setImageUrl('');
  };

  const handleSelectCatalogOption = (val: string) => {
    setSelectedCatalogId(val);
    if (val === 'OTRO') {
      setIsOtherManual(true);
      setEppName('');
      setBodyPartProtected('');
      return;
    }
    setIsOtherManual(false);
    const found = catalog.find(c => c.id === val);
    if (found) {
      setEppName(found.name);
      setEppCategory(found.category);
      setBodyPartProtected(found.bodyPartProtected);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showNotification('Solo se permiten imágenes JPG, PNG o WEBP.', 'warning');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
      showNotification('Fotografía cargada en la ficha del EPP.', 'success');
    } catch {
      showNotification('No se pudo procesar la fotografía seleccionada.', 'warning');
    }
  };

  const handleSaveEppItem = (e: React.FormEvent) => {
    e.preventDefault();
    const targetRole = (editingMatrixRole || selectedRoleKey).trim();
    if (!targetRole) {
      showNotification('Selecciona un cargo de la Base Maestra de Trabajadores.', 'warning');
      return;
    }
    if (!eppName.trim() || !bodyPartProtected.trim() || !technicalFeatures.trim()) {
      showNotification('Completa el nombre del EPP, parte protegida y especificaciones técnicas.', 'warning');
      return;
    }

    const roleMeta = masterRoles.find(r => r.jobRole.toLowerCase() === targetRole.toLowerCase());
    const area = roleMeta?.area || 'Operaciones';
    const existingMatrix = matrices.find(m => m.jobRole.toLowerCase() === targetRole.toLowerCase());
    const today = new Date().toISOString().split('T')[0];

    const itemPayload: EppMatrixDefinition = {
      id: editingItemId || `epp-${Date.now()}`,
      eppCode: `EPP-${String((existingMatrix?.items.length || 0) + 1).padStart(2, '0')}`,
      eppName: eppName.trim(),
      bodyZone: CATEGORY_TO_BODY_ZONE[eppCategory],
      catalogCategory: eppCategory,
      bodyPartProtected: bodyPartProtected.trim(),
      technicalFeatures: technicalFeatures.trim(),
      materialAndTechSpecs: materialSpecs.trim() || undefined,
      brandOrReference: brandOrReference.trim() || undefined,
      standardNormativeCert: standardNormativeCert.trim(),
      justifyingActivity: activityUse.trim(),
      inspectionMaintenanceCriteria: maintenanceCriteria.trim(),
      maintenanceInstructions: maintenanceCriteria.trim(),
      replacementCriteria: maintenanceCriteria.trim(),
      observations: observations.trim() || undefined,
      imageUrl: imageUrl || undefined,
      targetJobRoles: [targetRole],
      protectionAgainstHazards: activityUse.trim() || 'Según condiciones de uso',
      estimatedUsefulLifeDays: 180,
      isAiGenerated: false,
      reviewStatus: editingItemId ? 'EDITADO' : 'AGREGADO_MANUAL'
    };

    const nextItems = editingItemId
      ? (existingMatrix?.items || []).map(it => (it.id === editingItemId ? itemPayload : it))
      : [...(existingMatrix?.items || []), itemPayload];

    saveRoleEppMatrix({
      area: existingMatrix?.area || area,
      jobRole: targetRole,
      specificActivity: existingMatrix?.specificActivity || activityUse.trim() || 'Actividades propias del cargo',
      selectedEppCodes: nextItems.map(i => i.eppCode),
      items: nextItems,
      ipervHazardsAnalyzed: existingMatrix?.ipervHazardsAnalyzed || [],
      workersCount: roleMeta?.count ?? existingMatrix?.workersCount ?? 1,
      status: 'APROBADA',
      version: docMeta.version || 'V001',
      elaboratedBy: docMeta.elaboratedBy,
      reviewedBy: docMeta.reviewedBy,
      elaboratedAt: docMeta.elaboratedAt || today,
      companyName: docMeta.companyName || organization.name,
      companyNit: docMeta.companyNit || organization.nit,
      approvedBy: docMeta.approvedBy || 'Alta Dirección',
      approvedAt: today,
      validityStart: today,
      validityEnd: `${new Date().getFullYear()}-12-31`
    });

    setIsEppFormOpen(false);
    resetEppForm(targetRole);
  };

  const handleEditItem = (matrix: SmartRoleEppMatrix, item: EppMatrixDefinition) => {
    setEditingItemId(item.id);
    setEditingMatrixRole(matrix.jobRole);
    setSelectedRoleKey(matrix.jobRole);
    setEppName(item.eppName);
    setEppCategory(item.catalogCategory || 'OTROS');
    setBodyPartProtected(item.bodyPartProtected || '');
    setTechnicalFeatures(item.technicalFeatures || '');
    setMaterialSpecs(item.materialAndTechSpecs || '');
    setBrandOrReference(item.brandOrReference || '');
    setStandardNormativeCert(item.standardNormativeCert || '');
    setActivityUse(item.justifyingActivity || '');
    setMaintenanceCriteria(item.inspectionMaintenanceCriteria || item.maintenanceInstructions || '');
    setObservations(item.observations || '');
    setImageUrl(item.imageUrl || '');
    setIsEppFormOpen(true);
  };

  const handleDeleteItem = (matrix: SmartRoleEppMatrix, item: EppMatrixDefinition) => {
    if (!confirm(`¿Retirar "${item.eppName}" del cargo ${matrix.jobRole}?`)) return;
    const today = new Date().toISOString().split('T')[0];
    const nextItems = matrix.items.filter(i => i.id !== item.id);
    saveRoleEppMatrix({
      ...matrix,
      selectedEppCodes: nextItems.map(i => i.eppCode),
      items: nextItems,
      deletedItemsLog: [
        {
          eppCode: item.eppCode,
          eppName: item.eppName,
          reason: 'Retirado manualmente de la matriz del cargo',
          deletedBy: docMeta.elaboratedBy || 'Responsable SG-SST',
          deletedAt: today
        },
        ...(matrix.deletedItemsLog || [])
      ],
      approvedBy: docMeta.approvedBy || matrix.approvedBy,
      approvedAt: today
    });
  };

  const handleDuplicateToRole = () => {
    if (!duplicateSourceMatrix || !duplicateTargetRole.trim()) return;
    const targetRole = duplicateTargetRole.trim();
    const roleMeta = masterRoles.find(r => r.jobRole.toLowerCase() === targetRole.toLowerCase());
    const today = new Date().toISOString().split('T')[0];

    const clonedItems = duplicateSourceMatrix.items.map((it, idx) => ({
      ...it,
      id: `epp-${Date.now()}-${idx}`,
      targetJobRoles: [targetRole]
    }));

    saveRoleEppMatrix({
      area: roleMeta?.area || duplicateSourceMatrix.area,
      jobRole: targetRole,
      specificActivity: duplicateSourceMatrix.specificActivity,
      selectedEppCodes: clonedItems.map(i => i.eppCode),
      items: clonedItems,
      ipervHazardsAnalyzed: [],
      workersCount: roleMeta?.count || 1,
      status: 'APROBADA',
      version: docMeta.version || 'V001',
      elaboratedBy: docMeta.elaboratedBy,
      reviewedBy: docMeta.reviewedBy,
      elaboratedAt: docMeta.elaboratedAt || today,
      companyName: docMeta.companyName || organization.name,
      companyNit: docMeta.companyNit || organization.nit,
      approvedBy: docMeta.approvedBy || 'Alta Dirección',
      approvedAt: today,
      validityStart: today,
      validityEnd: `${new Date().getFullYear()}-12-31`
    });

    showNotification(`Configuración duplicada hacia el cargo "${targetRole}".`, 'success');
    setDuplicateSourceMatrix(null);
    setDuplicateTargetRole('');
  };

  return (
    <div className="space-y-4">
      {/* Encabezado y Botones de Exportación */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <HardHat className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                Matriz de Elementos de Protección Personal (EPP)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Constructor documental por cargo desde la Base Maestra de Trabajadores • Con fotografías, especificaciones y exportación corporativa.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCatalogModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Catálogo ({catalog.filter(c => c.isActive).length})</span>
            </button>
            <button
              type="button"
              disabled={matrices.length === 0}
              onClick={() => exportGeneralEppMatrixExcel(matrices, organization, docMeta)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>DESCARGAR EXCEL</span>
            </button>
            <button
              type="button"
              disabled={matrices.length === 0}
              onClick={() => exportGeneralEppMatrixPdf(matrices, organization, docMeta)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>DESCARGAR PDF</span>
            </button>
          </div>
        </div>

        {/* 1. Configuración de la Matriz */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100 text-xs">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Empresa</label>
            <input
              type="text"
              value={docMeta.companyName || organization.name || ''}
              onChange={e => setDocMeta(prev => ({ ...prev, companyName: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-800"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">NIT</label>
            <input
              type="text"
              value={docMeta.companyNit || organization.nit || ''}
              onChange={e => setDocMeta(prev => ({ ...prev, companyNit: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Fecha elaboración</label>
            <input
              type="date"
              value={docMeta.elaboratedAt || ''}
              onChange={e => setDocMeta(prev => ({ ...prev, elaboratedAt: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Elaboró</label>
            <input
              type="text"
              value={docMeta.elaboratedBy || ''}
              onChange={e => setDocMeta(prev => ({ ...prev, elaboratedBy: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Revisó / Aprobó</label>
            <input
              type="text"
              value={docMeta.approvedBy || ''}
              onChange={e => setDocMeta(prev => ({ ...prev, approvedBy: e.target.value, reviewedBy: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Versión</label>
            <input
              type="text"
              value={docMeta.version || 'V001'}
              onChange={e => setDocMeta(prev => ({ ...prev, version: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono font-bold text-teal-800"
            />
          </div>
        </div>
      </div>

      {/* Barra de Constructor: Seleccionar Cargo + Agregar EPP */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Cargo desde Base Maestra de Trabajadores ({masterRoles.length} cargos)
            </label>
            <select
              value={selectedRoleKey}
              onChange={e => setSelectedRoleKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
            >
              {masterRoles.length === 0 ? (
                <option value="">No hay cargos activos en Base Maestra</option>
              ) : (
                masterRoles.map(r => (
                  <option key={r.jobRole} value={r.jobRole}>
                    {r.jobRole} ({r.area} • {r.count} trab.)
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={!selectedRoleKey}
          onClick={() => {
            resetEppForm(selectedRoleKey);
            setIsEppFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-bold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Agregar EPP al Cargo</span>
        </button>
      </div>

      {/* Formulario de Especificaciones del EPP */}
      {isEppFormOpen && (
        <form onSubmit={handleSaveEppItem} className="bg-white rounded-2xl border-2 border-teal-500/40 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-black text-slate-900">
                {editingItemId ? `Editar EPP — ${editingMatrixRole}` : `Agregar EPP al cargo: ${editingMatrixRole || selectedRoleKey}`}
              </h4>
              <p className="text-xs text-slate-500">Diligencia las especificaciones técnicas y adjunta la fotografía real del elemento.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsEppFormOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Desplegable de Catálogo por Categorías */}
          {!editingItemId && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Seleccionar EPP del Catálogo</label>
                <select
                  value={selectedCatalogId}
                  onChange={e => handleSelectCatalogOption(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  <option value="">-- Selecciona un elemento o elige "Otro" --</option>
                  {(Object.keys(CATEGORY_LABELS) as EppCatalogCategory[]).map(cat => {
                    const itemsInCat = catalog.filter(c => c.isActive && c.category === cat);
                    if (itemsInCat.length === 0) return null;
                    return (
                      <optgroup key={cat} label={CATEGORY_LABELS[cat]}>
                        {itemsInCat.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                  <option value="OTRO">Otro (Registrar manualmente)</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Categoría</label>
                <select
                  value={eppCategory}
                  onChange={e => setEppCategory(e.target.value as EppCatalogCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {(Object.keys(CATEGORY_LABELS) as EppCatalogCategory[]).map(cat => (
                    <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Nombre del EPP *</label>
              <input
                type="text"
                required
                value={eppName}
                onChange={e => setEppName(e.target.value)}
                placeholder={isOtherManual ? 'Escribe el nombre del elemento...' : 'Nombre del elemento de protección'}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Parte del cuerpo protegida *</label>
              <input
                type="text"
                required
                value={bodyPartProtected}
                onChange={e => setBodyPartProtected(e.target.value)}
                placeholder="Ej. Cabeza, Ojos, Manos, Pies..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Marca y referencia (opcional)</label>
              <input
                type="text"
                value={brandOrReference}
                onChange={e => setBrandOrReference(e.target.value)}
                placeholder="Ej. 3M H-700, Steelpro..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Descripción y especificaciones técnicas *</label>
              <textarea
                rows={2}
                required
                value={technicalFeatures}
                onChange={e => setTechnicalFeatures(e.target.value)}
                placeholder="Especificaciones técnicas reales validadas por el profesional..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Material o características</label>
              <textarea
                rows={2}
                value={materialSpecs}
                onChange={e => setMaterialSpecs(e.target.value)}
                placeholder="Ej. Polietileno de alta densidad, nitrilo texturizado..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Norma técnica o certificación (cuando aplique)</label>
              <input
                type="text"
                value={standardNormativeCert}
                onChange={e => setStandardNormativeCert(e.target.value)}
                placeholder="Ej. ANSI Z89.1, NTC 1523 (dejar vacío si no aplica)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Actividad o condición de uso</label>
              <input
                type="text"
                value={activityUse}
                onChange={e => setActivityUse(e.target.value)}
                placeholder="Ej. Manipulación de cargas, exposición a ruido..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Observaciones</label>
              <input
                type="text"
                value={observations}
                onChange={e => setObservations(e.target.value)}
                placeholder="Notas adicionales..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs items-start">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Criterios de inspección, mantenimiento y reposición</label>
              <textarea
                rows={3}
                value={maintenanceCriteria}
                onChange={e => setMaintenanceCriteria(e.target.value)}
                placeholder="Inspección previa al uso, limpieza periódica, reposición inmediata ante deterioro o vencimiento..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>

            {/* Fotografía del EPP */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="font-bold text-slate-700 block">Fotografía del elemento (JPG, PNG, WEBP)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div className="flex items-center gap-3">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={eppName || 'EPP'}
                    className="w-20 h-16 object-contain rounded-lg border border-slate-300 bg-white p-1"
                  />
                ) : (
                  <div className="w-20 h-16 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-300 bg-white text-teal-800 font-bold hover:bg-teal-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{imageUrl ? 'Reemplazar foto' : 'Cargar fotografía'}</span>
                  </button>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 font-bold hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Quitar</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEppFormOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{editingItemId ? 'Guardar Cambios' : 'Incorporar a la Matriz'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Visualización de la Matriz por Cargo */}
      {matrices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <HardHat className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">Aún no hay elementos agregados a la Matriz de EPP</p>
          <p className="text-xs text-slate-500">
            Selecciona un cargo de la Base Maestra arriba y haz clic en <strong>Agregar EPP al Cargo</strong> para comenzar.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {matrices.map(matrix => (
            <div key={matrix.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-teal-700 text-white text-xs font-black">
                    {matrix.jobRole}
                  </span>
                  <span className="text-xs text-slate-600 font-semibold">
                    Área: {matrix.area} • {matrix.items.length} EPP asignado(s)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDuplicateSourceMatrix(matrix);
                      setDuplicateTargetRole(masterRoles.find(r => r.jobRole !== matrix.jobRole)?.jobRole || '');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar a otro cargo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRoleKey(matrix.jobRole);
                      resetEppForm(matrix.jobRole);
                      setIsEppFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-300 text-teal-800 hover:bg-teal-100 text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar EPP</span>
                  </button>
                </div>
              </div>

              {matrix.items.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Este cargo no tiene EPP asignados.
                </div>
              ) : (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {matrix.items.map(item => (
                    <div key={item.id} className="rounded-xl border border-slate-200 p-3.5 flex flex-col justify-between gap-3 hover:border-teal-300 transition-colors bg-white">
                      <div className="flex items-start gap-3">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.eppName}
                            className="w-16 h-16 object-contain rounded-lg border border-slate-200 bg-slate-50 p-1 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-lg border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                            <HardHat className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-bold uppercase text-teal-700 block">
                            {item.bodyPartProtected || item.bodyZone.replace(/_/g, ' ')}
                          </span>
                          <h5 className="text-xs font-black text-slate-900 leading-snug">{item.eppName}</h5>
                          {item.brandOrReference && (
                            <span className="text-[11px] text-slate-500 block mt-0.5">Ref: {item.brandOrReference}</span>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-600 space-y-1 border-t border-slate-100 pt-2">
                        <p className="line-clamp-2"><strong className="text-slate-800">Especificaciones:</strong> {item.technicalFeatures}</p>
                        {item.standardNormativeCert && (
                          <p><strong className="text-slate-800">Norma:</strong> {item.standardNormativeCert}</p>
                        )}
                        {item.justifyingActivity && (
                          <p><strong className="text-slate-800">Uso:</strong> {item.justifyingActivity}</p>
                        )}
                        {(item.inspectionMaintenanceCriteria || item.maintenanceInstructions) && (
                          <p className="line-clamp-2">
                            <strong className="text-slate-800">Mantenimiento:</strong> {item.inspectionMaintenanceCriteria || item.maintenanceInstructions}
                          </p>
                        )}
                      </div>

                      <div className="flex justify-end gap-1.5 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleEditItem(matrix, item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(matrix, item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 text-[11px] font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal: Administrar Catálogo de EPP */}
      {isCatalogModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-black text-slate-900">Catálogo Administrable de EPP</h3>
              <button
                type="button"
                onClick={() => setIsCatalogModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <input
                  type="text"
                  placeholder="Nombre nuevo EPP..."
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                />
                <select
                  value={newCatCategory}
                  onChange={e => setNewCatCategory(e.target.value as EppCatalogCategory)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                >
                  {(Object.keys(CATEGORY_LABELS) as EppCatalogCategory[]).map(c => (
                    <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Parte protegida..."
                    value={newCatBodyPart}
                    onChange={e => setNewCatBodyPart(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCatName.trim()) return;
                      setCatalog(prev => [
                        {
                          id: `cat-${Date.now()}`,
                          code: `EPP-USR-${prev.length + 1}`,
                          name: newCatName.trim(),
                          category: newCatCategory,
                          bodyZone: CATEGORY_TO_BODY_ZONE[newCatCategory],
                          bodyPartProtected: newCatBodyPart.trim() || CATEGORY_LABELS[newCatCategory],
                          isActive: true,
                          isCustom: true
                        },
                        ...prev
                      ]);
                      setNewCatName('');
                      setNewCatBodyPart('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 text-white font-bold cursor-pointer"
                  >
                    Agregar
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {catalog.map(item => (
                  <div key={item.id} className="p-2.5 flex items-center justify-between gap-2">
                    <div>
                      <strong className={item.isActive ? 'text-slate-900' : 'text-slate-400 line-through'}>
                        {item.name}
                      </strong>
                      <span className="block text-[10px] text-slate-500">
                        {CATEGORY_LABELS[item.category]} • {item.bodyPartProtected}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCatalog(prev =>
                          prev.map(c => (c.id === item.id ? { ...c, isActive: !c.isActive } : c))
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                        item.isActive
                          ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {item.isActive ? 'Desactivar' : 'Activar'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Duplicar configuración a otro cargo */}
      {duplicateSourceMatrix && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
            <h3 className="text-sm font-black text-slate-900">
              Duplicar EPP de "{duplicateSourceMatrix.jobRole}"
            </h3>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Cargo destino (Base Maestra)</label>
              <select
                value={duplicateTargetRole}
                onChange={e => setDuplicateTargetRole(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                {masterRoles
                  .filter(r => r.jobRole !== duplicateSourceMatrix.jobRole)
                  .map(r => (
                    <option key={r.jobRole} value={r.jobRole}>{r.jobRole}</option>
                  ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDuplicateSourceMatrix(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!duplicateTargetRole}
                onClick={handleDuplicateToRole}
                className="px-4 py-1.5 rounded-lg bg-teal-700 text-white font-bold cursor-pointer"
              >
                Duplicar Configuración
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
