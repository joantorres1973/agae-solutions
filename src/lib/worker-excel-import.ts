// src/lib/worker-excel-import.ts
/**
 * Motor de Carga Masiva y Procesamiento Inteligente de Trabajadores en Excel/CSV
 * Base Normativa: Decreto 1072 de 2015 y Resolución 0312 de 2019
 * AGAE SOLUTIONS - Base Maestra de Trabajadores & Expediente Digital 360°
 */

import ExcelJS from 'exceljs';
import { embedOrganizationLogoInWorkbook } from './export-matrices-excel';
import {
  MasterWorker,
  WorkerDocType,
  WorkerEducationLevel,
  WorkerContractType,
  WorkerWorkModality,
  WorkerWorkShift,
  WorkerStatus
} from '@/types/worker';

export interface ParsedWorkerRow {
  id: string; // ID temporal para la tabla previa
  rawRowNumber: number;
  firstName: string;
  lastName: string;
  fullName: string;
  docType: WorkerDocType;
  docNumber: string;
  position: string;
  hireDate: string; // YYYY-MM-DD
  birthDate?: string; // YYYY-MM-DD
  salary?: number;
  salaryFormatted?: string;
  address?: string;
  phone: string;
  email: string;
  educationLevel: WorkerEducationLevel;
  area: string;
  siteId?: string;
  siteName: string;
  processId?: string;
  processName: string;
  immediateBoss?: string;
  immediateBossId?: string;
  contractType: WorkerContractType;
  workModality: WorkerWorkModality;
  workShift: WorkerWorkShift;
  hasSstResponsibilities: boolean;
  sstRoleCategory?: MasterWorker['sstRoleCategory'];
  sstRoleTitle?: string;
  sstResponsibilitiesNotes?: string;
  status: WorkerStatus;
  isValid: boolean;
  errors: string[];
  isDuplicate: boolean;
  selected: boolean;
}

export interface ParseWorkerExcelOptions {
  defaultSiteId?: string;
  defaultSiteName?: string;
  defaultArea?: string;
  defaultProcessId?: string;
  defaultProcessName?: string;
  existingWorkers?: MasterWorker[];
  autoDetectSstResponsibilities?: boolean;
}

/**
 * Normaliza cadenas removiendo acentos y pasando a mayúsculas
 */
function cleanHeader(header: string): string {
  return header
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '');
}

/**
 * Divide inteligentemente un nombre completo en nombres y apellidos
 * Soporta nombres hispanos de 1 a 6 partes (ej. "JUAN CARLOS SILVA RINCON" -> "JUAN CARLOS" y "SILVA RINCON")
 */
export function splitFullNameIntoFirstAndLast(rawFullName: string): { firstName: string; lastName: string } {
  const parts = rawFullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstName: '', lastName: '' };
  }
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '-' };
  }
  if (parts.length === 2) {
    return { firstName: parts[0], lastName: parts[1] };
  }
  if (parts.length === 3) {
    // Si la primera y segunda forman un nombre compuesto común (e.g. JUAN CARLOS SILVA), 2 nombres 1 apellido
    // De lo contrario 1 nombre 2 apellidos (e.g. CARLOS SILVA RINCON)
    const compoundFirstNames = ['JUAN', 'JOSE', 'MARIA', 'LUIS', 'CARLOS', 'ANA', 'LIZETH', 'JEIMY', 'MAIRA', 'OMAR', 'JULIAN'];
    if (compoundFirstNames.includes(parts[0].toUpperCase())) {
      return { firstName: `${parts[0]} ${parts[1]}`, lastName: parts[2] };
    }
    return { firstName: parts[0], lastName: `${parts[1]} ${parts[2]}` };
  }
  // 4 o más palabras: las últimas dos suelen ser apellidos paterno y materno
  const lastName = parts.slice(-2).join(' ');
  const firstName = parts.slice(0, -2).join(' ');
  return { firstName, lastName };
}

/**
 * Parsea fechas de Excel (números seriales, Date objects o texto DD/MM/AAAA) a YYYY-MM-DD
 */
export function parseExcelDate(val: any, fallbackDate?: string): string {
  const today = fallbackDate || new Date().toISOString().substring(0, 10);
  if (val === undefined || val === null || val === '') return today;

  // Si es un objeto Date
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().substring(0, 10);
  }

  // Si es un número serial de Excel (ej: 45017)
  if (typeof val === 'number' && val > 1000 && val < 100000) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const millis = val * 86400 * 1000;
    const dateObj = new Date(excelEpoch.getTime() + millis);
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toISOString().substring(0, 10);
    }
  }

  const str = String(val).trim();
  if (!str) return today;

  // Si viene en formato ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  // Si viene en formato DD/MM/YYYY o D/M/YYYY
  const slashParts = str.split(/[\/\-]/);
  if (slashParts.length === 3) {
    let day = parseInt(slashParts[0], 10);
    let month = parseInt(slashParts[1], 10);
    let year = parseInt(slashParts[2], 10);

    // Si el año está primero: YYYY/MM/DD
    if (slashParts[0].length === 4) {
      year = parseInt(slashParts[0], 10);
      month = parseInt(slashParts[1], 10);
      day = parseInt(slashParts[2], 10);
    }

    if (year < 100) year += 2000; // Por si viene año a 2 dígitos (e.g. 23 -> 2023)

    if (year > 1900 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return `${year}-${mm}-${dd}`;
    }
  }

  return today;
}

/**
 * Normaliza valores de salario como número
 */
export function parseSalary(val: any): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'number') return val;
  const cleaned = String(val).replace(/[^0-9]/g, '');
  if (!cleaned) return undefined;
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? undefined : num;
}

/**
 * Normaliza nivel educativo
 */
export function normalizeEducationLevel(val: any): WorkerEducationLevel {
  const str = String(val || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (str.includes('DOCTOR') || str.includes('PHD')) return 'DOCTORADO';
  if (str.includes('MAESTR') || str.includes('MASTER')) return 'MAESTRIA';
  if (str.includes('ESPECIALIZ')) return 'ESPECIALIZACION';
  if (str.includes('PROFESIONAL') || str.includes('UNIVERSITARI') || str.includes('INGENI') || str.includes('ABOGAD') || str.includes('MEDIC') || str.includes('LICENCIAD')) return 'PROFESIONAL';
  if (str.includes('TECNOLOG')) return 'TECNOLOGO';
  if (str.includes('TECNIC')) return 'TECNICO';
  if (str.includes('BACHILLER') || str.includes('SECUNDARIA') || str.includes('MEDIA')) return 'BACHILLERATO';
  if (str.includes('PRIMARIA')) return 'PRIMARIA';
  return 'BACHILLERATO';
}

/**
 * Auto-detecta si el cargo tiene responsabilidades asignadas en SG-SST (Dec. 1072 / Res. 0312)
 */
export function detectSstRole(position: string): {
  hasSstResponsibilities: boolean;
  category?: MasterWorker['sstRoleCategory'];
  title?: string;
  notes?: string;
} {
  const pos = position.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (pos.includes('gerente general') || pos.includes('representante legal') || pos.includes('director general') || pos.includes('presidente')) {
    return {
      hasSstResponsibilities: true,
      category: 'ALTA_DIRECCION',
      title: 'Alta Dirección / Representante Legal',
      notes: 'Asignar recursos humanos, financieros y técnicos; evaluar anualmente la gestión del SG-SST y rendir cuentas sobre la eficacia del sistema.'
    };
  }

  if (pos.includes('hseq') || pos.includes('sst') || pos.includes('seguridad y salud') || pos.includes('salud ocupacional') || pos.includes('seguridad industrial') || pos.includes('coordinador sst')) {
    return {
      hasSstResponsibilities: true,
      category: 'RESPONSABLE_SST',
      title: 'Responsable / Líder del SG-SST',
      notes: 'Planear, organizar, dirigir, desarrollar y aplicar el SG-SST; coordinar auditorías, IPEVR, capacitaciones e informar a la alta dirección sobre el desempeño.'
    };
  }

  if (pos.includes('jefe de produccion') || pos.includes('gerente de operaciones') || pos.includes('director comercial') || pos.includes('jefe') || pos.includes('director') || pos.includes('lider de proceso')) {
    return {
      hasSstResponsibilities: true,
      category: 'LIDERES_PROCESO',
      title: 'Líder de Proceso / Jefatura',
      notes: 'Garantizar el cumplimiento de normas de SST en su proceso misional; facilitar la participación de trabajadores y reportar actos/condiciones inseguras.'
    };
  }

  if (pos.includes('supervisor') || pos.includes('coordinador') || pos.includes('encargado') || pos.includes('bodega')) {
    return {
      hasSstResponsibilities: true,
      category: 'SUPERVISORES_MANDOS_MEDIOS',
      title: 'Supervisor Operativo / Mandos Medios',
      notes: 'Verificar el uso obligatorio de EPP, permisos de trabajo de alto riesgo y cumplimiento de procedimientos seguros en el frente operativo.'
    };
  }

  return {
    hasSstResponsibilities: false
  };
}

/**
 * Lee un archivo Excel (.xlsx, .xls) o CSV y extrae la lista de trabajadores validada
 */
export async function parseWorkersFromExcel(
  file: File,
  options: ParseWorkerExcelOptions = {}
): Promise<ParsedWorkerRow[]> {
  const buffer = await file.arrayBuffer();
  const existingDocs = new Set(
    (options.existingWorkers || []).map(w => w.docNumber.replace(/\D/g, ''))
  );

  const parsedRows: ParsedWorkerRow[] = [];
  const fileName = (file.name || '').toLowerCase();

  if (fileName.endsWith('.csv')) {
    // Procesamiento rápido de CSV
    const text = new TextDecoder('utf-8').decode(buffer);
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length <= 1) return [];

    // Detectar separador (; o ,)
    const firstLine = lines[0];
    const delimiter = firstLine.includes(';') ? ';' : ',';

    const rawHeaders = firstLine.split(delimiter).map(h => h.replace(/^["']|["']$/g, '').trim());
    const headerMap = mapHeadersToFields(rawHeaders);

    lines.slice(1).forEach((line, idx) => {
      const cols = line.split(delimiter).map(c => c.replace(/^["']|["']$/g, '').trim());
      const row = processWorkerDataRow(cols, headerMap, idx + 2, options, existingDocs);
      if (row) parsedRows.push(row);
    });

    return parsedRows;
  }

  // Procesamiento nativo con ExcelJS (.xlsx / .xls)
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) return [];

  // Buscar la fila de encabezados
  let headerRowIndex = 1;
  let headerMap: Record<string, number> = {};

  for (let r = 1; r <= Math.min(10, worksheet.rowCount); r++) {
    const row = worksheet.getRow(r);
    const rowValues: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell) => {
      rowValues.push(String(cell.text || cell.value || '').trim());
    });

    const testMap = mapHeadersToFields(rowValues);
    // Si encontramos al menos 'name' o 'docNumber' o 'position'
    if (testMap['name'] !== undefined || (testMap['firstName'] !== undefined && testMap['lastName'] !== undefined) || testMap['docNumber'] !== undefined) {
      headerRowIndex = r;
      headerMap = testMap;
      break;
    }
  }

  // Si no se detectó por nombres, asignar mapa por posición si coincide con el estándar del usuario
  if (Object.keys(headerMap).length === 0) {
    headerMap = {
      name: 0,
      docNumber: 1,
      position: 2,
      hireDate: 3,
      birthDate: 4,
      salary: 5,
      address: 6,
      phone: 7,
      email: 8,
      educationLevel: 9
    };
  }

  // Recorrer filas de datos
  for (let r = headerRowIndex + 1; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const cols: any[] = [];
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      // ExcelJS es 1-indexed, ajustamos a 0-indexed
      cols[colNumber - 1] = cell.value;
    });

    // Ignorar filas completamente vacías
    const hasAnyValue = cols.some(c => c !== undefined && c !== null && String(c).trim() !== '');
    if (!hasAnyValue) continue;

    const parsedRow = processWorkerDataRow(cols, headerMap, r, options, existingDocs);
    if (parsedRow) {
      parsedRows.push(parsedRow);
    }
  }

  return parsedRows;
}

/**
 * Mapea los nombres de columnas a nombres de atributos estándar
 */
function mapHeadersToFields(headers: string[]): Record<string, number> {
  const map: Record<string, number> = {};

  headers.forEach((h, idx) => {
    const clean = cleanHeader(h);

    if (clean.includes('NOMBREYAPELLIDO') || clean.includes('NOMBRESYAPELLIDOS') || clean.includes('NOMBRECOMPLETO') || clean === 'TRABAJADOR' || clean === 'COLABORADOR' || clean === 'EMPLEADO') {
      map['name'] = idx;
    } else if (clean === 'NOMBRE' || clean === 'NOMBRES' || clean === 'PRIMERNOMBRE') {
      map['firstName'] = idx;
    } else if (clean === 'APELLIDO' || clean === 'APELLIDOS' || clean === 'PRIMERAPELLIDO') {
      map['lastName'] = idx;
    } else if (clean.includes('IDENTIFICACION') || clean.includes('CEDULA') || clean.includes('DOCUMENTO') || clean.includes('NUMERODOCUMENTO') || clean === 'CC' || clean === 'DOC' || clean === 'NRODOC') {
      map['docNumber'] = idx;
    } else if (clean.includes('TIPOIDENTIFICACION') || clean.includes('TIPODOCUMENTO') || clean.includes('TIPODOC')) {
      map['docType'] = idx;
    } else if (clean.includes('CARGO') || clean.includes('PUESTO') || clean.includes('POSICION') || clean.includes('ROL')) {
      map['position'] = idx;
    } else if (clean.includes('FECHAINGRESO') || clean.includes('FECHADEINGRESO') || clean === 'INGRESO' || clean === 'CONTRATACION') {
      map['hireDate'] = idx;
    } else if (clean.includes('FECHANACIMIENTO') || clean.includes('FECHADENACIMIENTO') || clean === 'NACIMIENTO') {
      map['birthDate'] = idx;
    } else if (clean.includes('SALARIO') || clean.includes('SUELDO') || clean.includes('REMUNERACION')) {
      map['salary'] = idx;
    } else if (clean.includes('DIRECCION') || clean.includes('RESIDENCIA') || clean.includes('DOMICILIO')) {
      map['address'] = idx;
    } else if (clean.includes('TELEFONO') || clean.includes('CELULAR') || clean.includes('MOVIL') || clean === 'TEL') {
      map['phone'] = idx;
    } else if (clean.includes('CORREO') || clean.includes('EMAIL') || clean.includes('MAIL')) {
      map['email'] = idx;
    } else if (clean.includes('NIVELEDUCATIVO') || clean.includes('ESCOLARIDAD') || clean.includes('EDUCACION') || clean.includes('ESTUDIOS')) {
      map['educationLevel'] = idx;
    } else if (clean.includes('AREA') || clean.includes('DEPARTAMENTO') || clean.includes('SECCION')) {
      map['area'] = idx;
    } else if (clean.includes('SEDE') || clean.includes('CENTRODETRABAJO') || clean.includes('PLANTA')) {
      map['siteName'] = idx;
    } else if (clean.includes('PROCESO') || clean.includes('MACROPROCESO')) {
      map['processName'] = idx;
    } else if (clean.includes('TIPOCONTRATO') || clean.includes('CONTRATO')) {
      map['contractType'] = idx;
    } else if (
      clean.includes('JEFE') ||
      clean.includes('REPORTAA') ||
      clean.includes('AQUIENREPORTA') ||
      clean.includes('SUPERIOR') ||
      clean.includes('LIDERINMEDIATO')
    ) {
      map['immediateBoss'] = idx;
    }
  });

  return map;
}

/**
 * Procesa una fila individual de datos y genera el modelo `ParsedWorkerRow`
 */
function processWorkerDataRow(
  cols: any[],
  headerMap: Record<string, number>,
  rawRowNumber: number,
  options: ParseWorkerExcelOptions,
  existingDocs: Set<string>
): ParsedWorkerRow | null {
  const getVal = (field: string) => {
    const idx = headerMap[field];
    if (idx === undefined || idx < 0 || idx >= cols.length) return '';
    const v = cols[idx];
    if (v === undefined || v === null) return '';
    if (typeof v === 'object' && 'text' in v) return String(v.text).trim();
    if (typeof v === 'object' && 'result' in v) return String(v.result).trim();
    return String(v).trim();
  };

  const getRawVal = (field: string) => {
    const idx = headerMap[field];
    if (idx === undefined || idx < 0 || idx >= cols.length) return undefined;
    return cols[idx];
  };

  // Nombres y Apellidos
  let firstName = '';
  let lastName = '';
  const singleFullName = getVal('name');

  if (singleFullName) {
    const splitted = splitFullNameIntoFirstAndLast(singleFullName);
    firstName = splitted.firstName;
    lastName = splitted.lastName;
  } else {
    firstName = getVal('firstName');
    lastName = getVal('lastName');
  }

  // Documento
  const rawDocNumber = getVal('docNumber');
  const cleanDocNumber = rawDocNumber.replace(/[^0-9A-Za-z-]/g, '').trim();

  // Si no hay nombre ni documento, descartar la fila (posible fila en blanco)
  if (!firstName && !lastName && !cleanDocNumber) {
    return null;
  }

  const errors: string[] = [];
  if (!cleanDocNumber) {
    errors.push('Falta el número de documento de identificación');
  }
  if (!firstName && !lastName) {
    errors.push('Falta el nombre del trabajador');
  }

  // Cargo
  const position = getVal('position') || 'Colaborador Operativo';

  // Fechas
  const rawHireDate = getRawVal('hireDate');
  const hireDate = parseExcelDate(rawHireDate, new Date().toISOString().substring(0, 10));

  const rawBirthDate = getRawVal('birthDate');
  const birthDate = rawBirthDate ? parseExcelDate(rawBirthDate, undefined) : undefined;

  // Salario
  const rawSalary = getRawVal('salary');
  const salary = parseSalary(rawSalary);
  const salaryFormatted = salary ? `$ ${salary.toLocaleString('es-CO')}` : undefined;

  // Contacto
  const address = getVal('address') || undefined;
  const rawPhone = getVal('phone');
  const phone = rawPhone ? rawPhone.replace(/[^0-9+ ]/g, '').trim() : '300 000 0000';

  const rawEmail = getVal('email');
  const email = rawEmail && rawEmail.includes('@')
    ? rawEmail.toLowerCase().trim()
    : `colaborador.${cleanDocNumber || Date.now()}@empresa.com`;

  // Nivel Educativo
  const rawEducation = getVal('educationLevel');
  const educationLevel = normalizeEducationLevel(rawEducation);

  // Área
  const rawArea = getVal('area');
  let area = rawArea || options.defaultArea || 'Operaciones y Logística';
  if (!rawArea && position) {
    const pos = position.toLowerCase();
    if (pos.includes('gerente') || pos.includes('director general')) area = 'Dirección General';
    else if (pos.includes('hseq') || pos.includes('seguridad')) area = 'HSEQ y Seguridad Vial';
    else if (pos.includes('administra') || pos.includes('contab') || pos.includes('financ')) area = 'Administrativa y Financiera';
    else if (pos.includes('comercial') || pos.includes('ventas') || pos.includes('diseno') || pos.includes('diseñador')) area = 'Comercial y Ventas';
    else if (pos.includes('mantenimiento') || pos.includes('infraestructura')) area = 'Mantenimiento e Infraestructura';
    else if (pos.includes('produccion') || pos.includes('impresion') || pos.includes('operacion') || pos.includes('auxiliar')) area = 'Operaciones y Logística';
  }

  // Sede
  const rawSiteName = getVal('siteName');
  const siteName = rawSiteName || options.defaultSiteName || 'Sede Principal';
  const siteId = options.defaultSiteId || 'site-1';

  // Proceso
  const rawProcessName = getVal('processName');
  const processName = rawProcessName || options.defaultProcessName || 'Operaciones & Prestación del Servicio';
  const processId = options.defaultProcessId || undefined;

  // Jefe Inmediato / ¿A quién reporta?
  const rawImmediateBoss = getVal('immediateBoss');
  let immediateBoss = rawImmediateBoss || undefined;
  let immediateBossId: string | undefined = undefined;
  if (rawImmediateBoss && options.existingWorkers && options.existingWorkers.length > 0) {
    const matchedExisting = options.existingWorkers.find(
      w =>
        `${w.firstName} ${w.lastName}`.toLowerCase() === rawImmediateBoss.toLowerCase() ||
        rawImmediateBoss.toLowerCase().includes(`${w.firstName} ${w.lastName}`.toLowerCase()) ||
        (w.position || '').toLowerCase() === rawImmediateBoss.toLowerCase()
    );
    if (matchedExisting) {
      immediateBossId = matchedExisting.id;
      immediateBoss = `${matchedExisting.firstName} ${matchedExisting.lastName} (${matchedExisting.position})`;
    }
  }

  // Tipo de contrato
  let contractType: WorkerContractType = 'TERMINO_INDEFINIDO';
  const rawContract = getVal('contractType').toLowerCase();
  if (rawContract.includes('fijo')) contractType = 'TERMINO_FIJO';
  else if (rawContract.includes('obra') || rawContract.includes('labor')) contractType = 'OBRA_LABOR';
  else if (rawContract.includes('prestacion') || rawContract.includes('servicios')) contractType = 'PRESTACION_SERVICIOS';
  else if (rawContract.includes('aprendiz') || rawContract.includes('sena')) contractType = 'APRENDIZAJE';

  // Detección SST
  const sstDetection = detectSstRole(position);
  const hasSstResponsibilities = options.autoDetectSstResponsibilities !== false ? sstDetection.hasSstResponsibilities : false;

  // Verificación de duplicado en la base de datos
  const cleanDocOnlyDigits = cleanDocNumber.replace(/\D/g, '');
  const isDuplicate = existingDocs.has(cleanDocOnlyDigits);
  if (isDuplicate) {
    errors.push('El documento ya está registrado en la Base Maestra');
  }

  // Tipo de documento
  let docType: WorkerDocType = 'CC';
  const rawDocType = getVal('docType').toUpperCase();
  if (rawDocType.includes('CE')) docType = 'CE';
  else if (rawDocType.includes('PAS') || rawDocType.includes('PASAPORTE')) docType = 'PASAPORTE';
  else if (rawDocType.includes('PEP')) docType = 'PEP';
  else if (rawDocType.includes('PPT')) docType = 'PPT';

  const isValid = errors.length === 0 || (errors.length === 1 && isDuplicate);

  return {
    id: `temp-${rawRowNumber}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    rawRowNumber,
    firstName: firstName || 'Nombre',
    lastName: lastName || 'Apellido',
    fullName: `${firstName} ${lastName}`.trim(),
    docType,
    docNumber: cleanDocNumber,
    position,
    hireDate,
    birthDate,
    salary,
    salaryFormatted,
    address,
    phone,
    email,
    educationLevel,
    area,
    siteId,
    siteName,
    processId,
    processName,
    immediateBoss,
    immediateBossId,
    contractType,
    workModality: 'PRESENCIAL',
    workShift: 'COMPLETA',
    hasSstResponsibilities,
    sstRoleCategory: sstDetection.category,
    sstRoleTitle: sstDetection.title,
    sstResponsibilitiesNotes: sstDetection.notes,
    status: 'ACTIVO',
    isValid,
    errors,
    isDuplicate,
    selected: !isDuplicate && isValid
  };
}

/**
 * Genera y descarga en el navegador una plantilla oficial Excel pre-formateada (.xlsx)
 */
export async function downloadWorkerTemplateExcel(organizationName = 'Starking Group S.A.S'): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - Base Maestra de Trabajadores';
  workbook.lastModifiedBy = 'AGAE SOLUTIONS';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Plantilla Trabajadores', {
    views: [{ showGridLines: true }]
  });

  // Membrete Institucional
  worksheet.mergeCells('A1:K1');
  const titleCell = worksheet.getCell('A1');
  titleCell.value = `AGAE SOLUTIONS • PLANTILLA OFICIAL DE CARGA MASIVA DE TRABAJADORES (RES. 0312 / DEC. 1072)`;
  titleCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } }; // Verde esmeralda oscuro
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  worksheet.getRow(1).height = 28;

  worksheet.mergeCells('A2:K2');
  const subCell = worksheet.getCell('A2');
  subCell.value = `Empresa: ${organizationName} | Diligencia las filas a partir de la fila 4. Los campos marcados con asterisco (*) son obligatorios.`;
  subCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF334155' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };
  worksheet.getRow(2).height = 20;

  // Fila 3: Encabezados de Columna
  const headers = [
    { title: 'NOMBRE Y APELLIDO *', key: 'name', width: 34, required: true },
    { title: 'IDENTIFICACION *', key: 'doc', width: 18, required: true },
    { title: 'CARGO *', key: 'pos', width: 32, required: true },
    { title: 'FECHA DE INGRESO *', key: 'hire', width: 20, required: true },
    { title: 'FECHA DE NACIMIENTO', key: 'birth', width: 22, required: false },
    { title: 'SALARIO', key: 'salary', width: 18, required: false },
    { title: 'DIRECCION', key: 'address', width: 30, required: false },
    { title: 'TELEFONO', key: 'phone', width: 18, required: false },
    { title: 'CORREO', key: 'email', width: 32, required: false },
    { title: 'NIVEL EDUCATIVO', key: 'education', width: 20, required: false },
    { title: 'AREA O DEPARTAMENTO', key: 'area', width: 26, required: false },
    { title: 'JEFE INMEDIATO / REPORTA A', key: 'immediateBoss', width: 30, required: false }
  ];

  const headerRow = worksheet.getRow(3);
  headerRow.height = 28;

  headers.forEach((h, idx) => {
    const colNumber = idx + 1;
    const cell = headerRow.getCell(colNumber);
    cell.value = h.title;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: h.required ? 'FF047857' : 'FF0F766E' }
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF064E3B' } },
      bottom: { style: 'medium', color: { argb: 'FF064E3B' } },
      left: { style: 'thin', color: { argb: 'FF065F46' } },
      right: { style: 'thin', color: { argb: 'FF065F46' } }
    };
    worksheet.getColumn(colNumber).width = h.width;
  });

  // Filas de ejemplo con datos idénticos al caso real de uso
  const sampleRows = [
    [
      'JUAN CARLOS SILVA RINCON',
      '1019053368',
      'Gerente General',
      '1/04/2023',
      '10/10/1990',
      '$ 3.000.000',
      'Calle 74 A #116b-60',
      '3004764949',
      'Proyectos@starking.com.co',
      'Profesional',
      'Dirección General',
      'Nivel Directivo Superior / Cabeza del Organigrama'
    ],
    [
      'CARLOS JULIO SILVA SILVA',
      '80263257',
      'Jefe De Produccion',
      '1/07/2024',
      '',
      '$ 1.750.905',
      'CRA 111 # 151D - 10',
      '3014131836',
      '',
      'Tecnólogo',
      'Operaciones y Logística',
      'JUAN CARLOS SILVA RINCON'
    ],
    [
      'LIZETH KATHERINE FORERO URBINA',
      '1014240663',
      'Auxiliar de produccion',
      '26/05/2025',
      '',
      '$ 1.750.905',
      'Calle 74 A #116b-60',
      '3143046832',
      '',
      'Bachillerato',
      'Operaciones y Logística',
      'CARLOS JULIO SILVA SILVA'
    ],
    [
      'MAIRA ALEJANDRA LOPEZ CARDENAS',
      '1023935665',
      'Asistente administrativa',
      '16/10/2025',
      '',
      '$ 1.750.905',
      'CALLE 48T SUR 2-40',
      '3227341365',
      'Administrativo@starking.com.co',
      'Técnico',
      'Administrativa y Financiera',
      'JUAN CARLOS SILVA RINCON'
    ],
    [
      'JEIMY ALEJANDRA TORRES URBINA',
      '1014299712',
      'Lider HSEQ',
      '1/04/2023',
      '28/08/1995',
      '$ 2.500.000',
      'Calle 74 A #116b-60',
      '3246052864',
      'Ing.alejatorres@gmail.com',
      'Profesional',
      'HSEQ y Seguridad Vial'
    ]
  ];

  sampleRows.forEach((rowValues, rIdx) => {
    const row = worksheet.addRow(rowValues);
    row.height = 22;
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: rIdx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' }
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
      if (colNumber === 2 || colNumber === 4 || colNumber === 5 || colNumber === 8) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (colNumber === 6) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    });
  });

  // Incrustar logo de la organización en esquina superior izquierda encima del nombre
  await embedOrganizationLogoInWorkbook(workbook, { name: organizationName });

  // Generar buffer y descargar en el navegador
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Plantilla_Carga_Masiva_Trabajadores_AGAE_${new Date().toISOString().substring(0, 10)}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}
