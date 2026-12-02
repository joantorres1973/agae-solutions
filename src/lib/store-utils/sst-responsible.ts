// Funciones puras extraídas de store.tsx (no usan estado de React).
import type { SstResponsibleProfile } from '@/types';

export const createCleanClientSstResponsible = (managerFullName = ''): SstResponsibleProfile => ({
  fullName: '',
  docType: 'CC',
  docNumber: '',
  professionalRole: 'ESPECIALISTA',
  profession: '',
  licenseNumber: '',
  licenseExpDate: '',
  course50hDate: '',
  course20hDate: '',
  courseEntity: '',
  appointmentDate: '',
  acceptanceDate: '',
  isFormallyAssigned: false,
  signedByManager: false,
  signedByResponsible: false,
  managerName: managerFullName,
  managerDocNumber: '',
  hvEvidenceId: undefined,
  hvFileName: undefined,
  hvFileUrl: undefined,
  licenseEvidenceId: undefined,
  licenseFileName: undefined,
  licenseFileUrl: undefined,
  courseEvidenceId: undefined,
  courseFileName: undefined,
  courseFileUrl: undefined,
  assignmentLetterEvidenceId: undefined
});

export const sanitizeClientSstResponsible = (
  raw: Partial<SstResponsibleProfile> | undefined | null,
  fallbackManagerName = ''
): SstResponsibleProfile => {
  const base = createCleanClientSstResponsible(fallbackManagerName);
  if (!raw || typeof raw !== 'object') return base;
  const isDemoHv = raw.hvEvidenceId === 'evi-hv-resp-01';
  const isDemoLic = raw.licenseEvidenceId === 'evi-lic-resp-01';
  const isDemoCourse = raw.courseEvidenceId === 'evi-curso50-resp-01';
  const isDemoName =
    raw.fullName === 'Ing. Carlos Andrés Mendoza' ||
    raw.fullName === 'Pendiente de Designación por Gerencia';
  const isDemoDoc = raw.docNumber === '80.123.456';
  const isDemoLicNum =
    raw.licenseNumber === 'RES-14589-2021' ||
    raw.licenseNumber === 'Pendiente de Designación';
  const isDemoEntity = raw.courseEntity === 'Servicio Nacional de Aprendizaje (SENA) / ARL Sura';
  const isDemoManager = raw.managerName === 'Dr. Roberto José Gómez Morales';

  return {
    ...base,
    ...raw,
    fullName: isDemoName ? '' : (raw.fullName || ''),
    docNumber: isDemoDoc ? '' : (raw.docNumber || ''),
    profession:
      raw.profession === 'Ingeniero Industrial - Esp. en Higiene y Seguridad Industrial' ||
        raw.profession === 'Profesional / Especialista SST'
        ? ''
        : (raw.profession || ''),
    licenseNumber: isDemoLicNum ? '' : (raw.licenseNumber || ''),
    licenseExpDate: raw.licenseExpDate === '2031-08-15' ? '' : (raw.licenseExpDate || ''),
    course50hDate: raw.course50hDate === '2023-06-10' ? '' : (raw.course50hDate || ''),
    course20hDate: raw.course20hDate === '2026-02-14' ? '' : (raw.course20hDate || ''),
    courseEntity: isDemoEntity ? '' : (raw.courseEntity || ''),
    managerName: isDemoManager ? fallbackManagerName : (raw.managerName || fallbackManagerName),
    managerDocNumber:
      raw.managerDocNumber === '79.456.123 de Bogotá' ? '' : (raw.managerDocNumber || ''),
    hvEvidenceId: isDemoHv ? undefined : raw.hvEvidenceId,
    hvFileName: isDemoHv ? undefined : raw.hvFileName,
    hvFileUrl: isDemoHv ? undefined : raw.hvFileUrl,
    licenseEvidenceId: isDemoLic ? undefined : raw.licenseEvidenceId,
    licenseFileName: isDemoLic ? undefined : raw.licenseFileName,
    licenseFileUrl: isDemoLic ? undefined : raw.licenseFileUrl,
    courseEvidenceId: isDemoCourse ? undefined : raw.courseEvidenceId,
    courseFileName: isDemoCourse ? undefined : raw.courseFileName,
    courseFileUrl: isDemoCourse ? undefined : raw.courseFileUrl
  };
};
