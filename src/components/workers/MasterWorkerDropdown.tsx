'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorker } from '@/types/worker';

const DEMO_NAME_PATTERNS = [
  'marcela rincón',
  'marcela rincon',
  'fernando ortiz',
  'carlos alberto mendoza',
  'carlos andrés mendoza',
  'carlos andres mendoza',
  'carlos mendoza',
  'diana carolina vargas',
  'andrés felipe gómez',
  'andres felipe gomez',
  'roberto josé gómez',
  'roberto jose gomez',
  'roberto gómez',
  'roberto gomez',
  'camila restrepo',
  'luis fernando castro',
  'sandra milena pineda',
  'jorge iván morales',
  'jorge ivan morales',
  'alejandro vega',
  'mariana restrepo',
  'alejandro morales',
  'javier ramírez',
  'javier ramirez',
  'mateo gómez',
  'mateo gomez',
  'david castro',
  'santiago morales',
  'fernando serrano',
  'claudia marcela hoyos',
  'ricardo restrepo',
  'viviana gómez',
  'viviana gomez',
  'carolina villa',
  'laura moreno'
];

export function isLegacyDemoWorkerName(name?: string | null): boolean {
  if (!name) return false;
  const lower = name.toLowerCase();
  return DEMO_NAME_PATTERNS.some(pattern => lower.includes(pattern));
}

export function useMasterWorkerDefaults() {
  const { workers, sstResponsible, characterization } = useApp();

  const activeWorkers = useMemo(() => {
    return (workers || []).filter(
      w => w.status !== 'INACTIVO' && !isLegacyDemoWorkerName(`${w.firstName || ''} ${w.lastName || ''}`)
    );
  }, [workers]);

  const sstWorkers = useMemo(() => {
    return activeWorkers.filter(w => w.hasSstResponsibilities);
  }, [activeWorkers]);

  const otherWorkers = useMemo(() => {
    return activeWorkers.filter(w => !w.hasSstResponsibilities);
  }, [activeWorkers]);

  const defaultSstLeader = useMemo(() => {
    const fromWorkers =
      activeWorkers.find(w => w.sstRoleCategory === 'RESPONSABLE_SST') ||
      activeWorkers.find(w =>
        /sst|hseq|seguridad y salud|salud ocupacional|siso/i.test(`${w.position || ''} ${w.sstRoleTitle || ''}`)
      );
    if (fromWorkers) {
      return `${fromWorkers.firstName} ${fromWorkers.lastName} (${fromWorkers.sstRoleTitle || fromWorkers.position || 'Responsable SG-SST'})`;
    }
    if (
      sstResponsible?.fullName &&
      sstResponsible.fullName.trim() &&
      !isLegacyDemoWorkerName(sstResponsible.fullName) &&
      !sstResponsible.fullName.includes('Pendiente')
    ) {
      return `${sstResponsible.fullName.trim()} (Responsable SG-SST)`;
    }
    if (sstWorkers.length > 0) {
      const w = sstWorkers[0];
      return `${w.firstName} ${w.lastName} (${w.sstRoleTitle || w.position})`;
    }
    if (activeWorkers.length > 0) {
      const w = activeWorkers[0];
      return `${w.firstName} ${w.lastName} (${w.position})`;
    }
    return '';
  }, [activeWorkers, sstWorkers, sstResponsible?.fullName]);

  const defaultSstLeaderNameOnly = useMemo(() => {
    const fromWorkers =
      activeWorkers.find(w => w.sstRoleCategory === 'RESPONSABLE_SST') ||
      activeWorkers.find(w =>
        /sst|hseq|seguridad y salud|salud ocupacional|siso/i.test(`${w.position || ''} ${w.sstRoleTitle || ''}`)
      );
    if (fromWorkers) return `${fromWorkers.firstName} ${fromWorkers.lastName}`;
    if (
      sstResponsible?.fullName &&
      sstResponsible.fullName.trim() &&
      !isLegacyDemoWorkerName(sstResponsible.fullName) &&
      !sstResponsible.fullName.includes('Pendiente')
    ) {
      return sstResponsible.fullName.trim();
    }
    if (sstWorkers.length > 0) return `${sstWorkers[0].firstName} ${sstWorkers[0].lastName}`;
    if (activeWorkers.length > 0) return `${activeWorkers[0].firstName} ${activeWorkers[0].lastName}`;
    return 'Responsable SG-SST';
  }, [activeWorkers, sstWorkers, sstResponsible?.fullName]);

  const defaultLegalRep = useMemo(() => {
    const fromWorkers =
      activeWorkers.find(w => w.sstRoleCategory === 'ALTA_DIRECCION') ||
      activeWorkers.find(w =>
        /gerente|representante legal|director general|presidente|propietario|alta direcci[oó]n/i.test(
          `${w.position || ''} ${w.sstRoleTitle || ''}`
        )
      );
    if (fromWorkers) {
      return `${fromWorkers.firstName} ${fromWorkers.lastName} (${fromWorkers.sstRoleTitle || fromWorkers.position || 'Representante Legal'})`;
    }
    const repName =
      (sstResponsible?.managerName && !isLegacyDemoWorkerName(sstResponsible.managerName) ? sstResponsible.managerName.trim() : '') ||
      (characterization?.identification?.representanteLegal && !isLegacyDemoWorkerName(characterization.identification.representanteLegal)
        ? characterization.identification.representanteLegal.trim()
        : '');
    if (repName) {
      return `${repName} (Representante Legal)`;
    }
    if (activeWorkers.length > 0) {
      const w = activeWorkers[0];
      return `${w.firstName} ${w.lastName} (${w.position})`;
    }
    return '';
  }, [activeWorkers, sstResponsible?.managerName, characterization?.identification?.representanteLegal]);

  const defaultLegalRepNameOnly = useMemo(() => {
    const fromWorkers =
      activeWorkers.find(w => w.sstRoleCategory === 'ALTA_DIRECCION') ||
      activeWorkers.find(w =>
        /gerente|representante legal|director general|presidente|propietario|alta direcci[oó]n/i.test(
          `${w.position || ''} ${w.sstRoleTitle || ''}`
        )
      );
    if (fromWorkers) return `${fromWorkers.firstName} ${fromWorkers.lastName}`;
    const repName =
      (sstResponsible?.managerName && !isLegacyDemoWorkerName(sstResponsible.managerName) ? sstResponsible.managerName.trim() : '') ||
      (characterization?.identification?.representanteLegal && !isLegacyDemoWorkerName(characterization.identification.representanteLegal)
        ? characterization.identification.representanteLegal.trim()
        : '');
    if (repName) return repName;
    if (activeWorkers.length > 0) return `${activeWorkers[0].firstName} ${activeWorkers[0].lastName}`;
    return 'Representante Legal';
  }, [activeWorkers, sstResponsible?.managerName, characterization?.identification?.representanteLegal]);

  const defaultCopasstRep = useMemo(() => {
    const fromWorkers = activeWorkers.find(w => w.sstRoleCategory === 'COMITES_BRIGADAS');
    if (fromWorkers) {
      return `${fromWorkers.firstName} ${fromWorkers.lastName} (${fromWorkers.sstRoleTitle || fromWorkers.position || 'Representante COPASST'})`;
    }
    if (activeWorkers.length > 0) {
      const w = activeWorkers[0];
      return `${w.firstName} ${w.lastName} (${w.position})`;
    }
    return '';
  }, [activeWorkers]);

  const defaultCopasstRepNameOnly = useMemo(() => {
    const fromWorkers = activeWorkers.find(w => w.sstRoleCategory === 'COMITES_BRIGADAS');
    if (fromWorkers) return `${fromWorkers.firstName} ${fromWorkers.lastName}`;
    if (activeWorkers.length > 0) return `${activeWorkers[0].firstName} ${activeWorkers[0].lastName}`;
    return 'Representante COPASST / Vigía SST';
  }, [activeWorkers]);

  const defaultSupervisor = useMemo(() => {
    const fromWorkers = activeWorkers.find(
      w => w.sstRoleCategory === 'SUPERVISORES_MANDOS_MEDIOS' || w.sstRoleCategory === 'LIDERES_PROCESO'
    );
    if (fromWorkers) {
      return `${fromWorkers.firstName} ${fromWorkers.lastName} (${fromWorkers.sstRoleTitle || fromWorkers.position || 'Supervisor'})`;
    }
    return defaultSstLeader;
  }, [activeWorkers, defaultSstLeader]);

  const sanitizeResponsible = (rawValue?: string | null, fallbackRole: string = 'SST'): string => {
    if (!rawValue || !rawValue.trim()) {
      if (fallbackRole === 'EMPTY' || fallbackRole === '') return '';
      if (fallbackRole === 'LEGAL') return defaultLegalRep || defaultLegalRepNameOnly;
      if (fallbackRole === 'COPASST') return defaultCopasstRep || defaultCopasstRepNameOnly;
      if (fallbackRole === 'SST') return defaultSstLeader || defaultSstLeaderNameOnly;
      return fallbackRole;
    }
    if (isLegacyDemoWorkerName(rawValue)) {
      const lower = rawValue.toLowerCase();
      if (
        fallbackRole === 'LEGAL' ||
        lower.includes('fernando ortiz') ||
        lower.includes('fernando serrano') ||
        lower.includes('roberto') ||
        lower.includes('alejandro morales') ||
        lower.includes('gerente') ||
        lower.includes('representante legal')
      ) {
        return fallbackRole === 'EMPTY' ? defaultLegalRep : (defaultLegalRep || defaultLegalRepNameOnly);
      }
      if (
        fallbackRole === 'COPASST' ||
        lower.includes('andrés felipe') ||
        lower.includes('andres felipe') ||
        lower.includes('copasst') ||
        lower.includes('vigía') ||
        lower.includes('vigia')
      ) {
        return defaultCopasstRep || defaultCopasstRepNameOnly;
      }
      if (fallbackRole && fallbackRole !== 'SST' && fallbackRole !== 'LEGAL' && fallbackRole !== 'COPASST' && fallbackRole !== 'EMPTY') {
        return fallbackRole;
      }
      return fallbackRole === 'EMPTY' ? defaultSstLeader : (defaultSstLeader || defaultSstLeaderNameOnly);
    }
    return rawValue;
  };

  return {
    activeWorkers,
    sstWorkers,
    otherWorkers,
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRep,
    defaultLegalRepNameOnly,
    defaultCopasstRep,
    defaultCopasstRepNameOnly,
    defaultSupervisor,
    sanitizeResponsible
  };
}

interface MasterWorkerDropdownProps {
  value: string;
  onChange: (newValue: string, worker?: MasterWorker) => void;
  placeholder?: string;
  emptyLabel?: string;
  required?: boolean;
  allowEmpty?: boolean;
  includeRoleInValue?: boolean;
  valueFormat?: 'WITH_ROLE' | 'NAME_ONLY' | string;
  includeInstitutionalRoles?: boolean;
  className?: string;
}

export const MasterWorkerDropdown: React.FC<MasterWorkerDropdownProps> = ({
  value,
  onChange,
  placeholder = '-- Seleccionar trabajador de la Base Principal --',
  emptyLabel,
  required = false,
  allowEmpty = true,
  includeRoleInValue = true,
  valueFormat,
  includeInstitutionalRoles = false,
  className = ''
}) => {
  const effectiveIncludeRole = valueFormat ? valueFormat !== 'NAME_ONLY' : includeRoleInValue;
  const effectivePlaceholder = emptyLabel || placeholder;
  const {
    activeWorkers,
    sstWorkers,
    otherWorkers,
    defaultSstLeaderNameOnly,
    defaultLegalRepNameOnly
  } = useMasterWorkerDefaults();

  const [manualMode, setManualMode] = useState(false);

  const formatWorkerValue = (w: MasterWorker) => {
    const fullName = `${w.firstName} ${w.lastName}`.trim();
    if (!effectiveIncludeRole) return fullName;
    const roleLabel = w.sstRoleTitle || w.position;
    return roleLabel ? `${fullName} (${roleLabel})` : fullName;
  };

  const formatWorkerLabel = (w: MasterWorker) => {
    const fullName = `${w.firstName} ${w.lastName}`.trim();
    const rolePart = w.sstRoleTitle
      ? `${w.position} — Rol SST: ${w.sstRoleTitle}`
      : `${w.position} (${w.area || 'General'})`;
    return `${fullName} • ${rolePart}`;
  };

  const cleanValue = isLegacyDemoWorkerName(value) ? '' : (value || '');

  const allOptionValues = useMemo(() => {
    const set = new Set<string>();
    activeWorkers.forEach(w => {
      set.add(formatWorkerValue(w));
      set.add(`${w.firstName} ${w.lastName}`.trim());
    });
    if (defaultSstLeaderNameOnly && defaultSstLeaderNameOnly !== 'Responsable SG-SST') {
      set.add(effectiveIncludeRole ? `${defaultSstLeaderNameOnly} (Responsable SG-SST)` : defaultSstLeaderNameOnly);
    }
    if (defaultLegalRepNameOnly && defaultLegalRepNameOnly !== 'Representante Legal') {
      set.add(effectiveIncludeRole ? `${defaultLegalRepNameOnly} (Representante Legal)` : defaultLegalRepNameOnly);
    }
    if (includeInstitutionalRoles) {
      set.add('Responsable del SG-SST / Líder HSEQ');
      set.add('Gerencia General / Representante Legal');
      set.add('COPASST / Vigía de SST');
      set.add('Comité de Convivencia Laboral');
      set.add('Brigada de Emergencias');
      set.add('Supervisores / Líderes de Proceso');
      set.add('Talento Humano');
    }
    return set;
  }, [activeWorkers, defaultSstLeaderNameOnly, defaultLegalRepNameOnly, effectiveIncludeRole, includeInstitutionalRoles]);

  if (manualMode) {
    return (
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          required={required}
          value={cleanValue}
          onChange={e => onChange(e.target.value)}
          placeholder="Escriba el nombre del responsable o cargo..."
          className={className || 'w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 text-xs'}
          autoFocus
        />
        <button
          type="button"
          onClick={() => setManualMode(false)}
          className="px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold shrink-0 border border-slate-300"
          title="Volver a desplegar de la Base Principal de Trabajadores"
        >
          Lista
        </button>
      </div>
    );
  }

  return (
    <select
      required={required}
      value={cleanValue}
      onChange={e => {
        if (e.target.value === '__MANUAL_INPUT__') {
          setManualMode(true);
          return;
        }
        const selectedVal = e.target.value;
        const matchedWorker = activeWorkers.find(
          w => formatWorkerValue(w) === selectedVal || `${w.firstName} ${w.lastName}`.trim() === selectedVal
        );
        onChange(selectedVal, matchedWorker);
      }}
      className={className || 'w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 text-xs'}
    >
      {allowEmpty && (
        <option value="">
          {activeWorkers.length > 0
            ? effectivePlaceholder
            : '-- Sin trabajadores en Base Principal (seleccione rol o cargue en Trabajadores) --'}
        </option>
      )}

      {/* Si el valor actual es personalizado y no está en la lista pero no es del demo, preservarlo visible */}
      {cleanValue && !allOptionValues.has(cleanValue) && (
        <option value={cleanValue}>{cleanValue}</option>
      )}

      {/* 1. Trabajadores de la Base Principal con Rol SST asignado */}
      {sstWorkers.length > 0 && (
        <optgroup label={`Trabajadores con Rol SST (${sstWorkers.length})`}>
          {sstWorkers.map(w => {
            const val = formatWorkerValue(w);
            return (
              <option key={`sst-${w.id}`} value={val}>
                🛡️ {formatWorkerLabel(w)}
              </option>
            );
          })}
        </optgroup>
      )}

      {/* 2. Resto de Trabajadores Activos de la Base Principal */}
      {otherWorkers.length > 0 && (
        <optgroup
          label={
            sstWorkers.length > 0
              ? `Otros Trabajadores de la Base Principal (${otherWorkers.length})`
              : `Base Principal de Trabajadores (${otherWorkers.length})`
          }
        >
          {otherWorkers.map(w => {
            const val = formatWorkerValue(w);
            return (
              <option key={`wrk-${w.id}`} value={val}>
                👤 {formatWorkerLabel(w)}
              </option>
            );
          })}
        </optgroup>
      )}

      {/* 3. Responsable SST / Representante Legal configurados si aún no están en la tabla de trabajadores */}
      {(defaultSstLeaderNameOnly !== 'Responsable SG-SST' || defaultLegalRepNameOnly !== 'Representante Legal') && (
        <optgroup label="Perfiles Directivos & Responsable SST">
          {defaultSstLeaderNameOnly !== 'Responsable SG-SST' &&
            !activeWorkers.some(w => `${w.firstName} ${w.lastName}`.trim().toLowerCase() === defaultSstLeaderNameOnly.toLowerCase()) && (
              <option
                value={effectiveIncludeRole ? `${defaultSstLeaderNameOnly} (Responsable SG-SST)` : defaultSstLeaderNameOnly}
              >
                ⭐ {defaultSstLeaderNameOnly} • Responsable del SG-SST
              </option>
            )}
          {defaultLegalRepNameOnly !== 'Representante Legal' &&
            !activeWorkers.some(w => `${w.firstName} ${w.lastName}`.trim().toLowerCase() === defaultLegalRepNameOnly.toLowerCase()) && (
              <option
                value={effectiveIncludeRole ? `${defaultLegalRepNameOnly} (Representante Legal)` : defaultLegalRepNameOnly}
              >
                🏢 {defaultLegalRepNameOnly} • Representante Legal / Alta Dirección
              </option>
            )}
        </optgroup>
      )}

      {/* 4. Instancias / Comités de apoyo opcionales */}
      {includeInstitutionalRoles && (
        <optgroup label="Comités e Instancias Organizacionales">
          <option value="Responsable del SG-SST / Líder HSEQ">Responsable del SG-SST / Líder HSEQ</option>
          <option value="Gerencia General / Representante Legal">Gerencia General / Representante Legal</option>
          <option value="COPASST / Vigía de SST">COPASST / Vigía de SST</option>
          <option value="Comité de Convivencia Laboral">Comité de Convivencia Laboral</option>
          <option value="Brigada de Emergencias">Brigada de Emergencias</option>
          <option value="Supervisores / Líderes de Proceso">Supervisores / Líderes de Proceso</option>
          <option value="Talento Humano">Talento Humano</option>
        </optgroup>
      )}

      <optgroup label="Entrada Manual">
        <option value="__MANUAL_INPUT__">✏️ Otro / Escribir manualmente...</option>
      </optgroup>
    </select>
  );
};

export const MasterWorkersGlobalDatalist: React.FC = () => {
  const { activeWorkers, defaultSstLeaderNameOnly, defaultLegalRepNameOnly } = useMasterWorkerDefaults();
  return (
    <>
      <datalist id="agae-master-workers-datalist">
        {activeWorkers.map(w => {
          const fullName = `${w.firstName} ${w.lastName}`.trim();
          const role = w.sstRoleTitle || w.position;
          return (
            <option
              key={`dl-role-${w.id}`}
              value={role ? `${fullName} (${role})` : fullName}
              label={`${w.position} — ${w.area || 'General'}`}
            />
          );
        })}
        {defaultSstLeaderNameOnly && defaultSstLeaderNameOnly !== 'Responsable SG-SST' && (
          <option value={`${defaultSstLeaderNameOnly} (Responsable SG-SST)`} />
        )}
        {defaultLegalRepNameOnly && defaultLegalRepNameOnly !== 'Representante Legal' && (
          <option value={`${defaultLegalRepNameOnly} (Representante Legal)`} />
        )}
      </datalist>
      <datalist id="agae-master-workers-name-datalist">
        {activeWorkers.map(w => {
          const fullName = `${w.firstName} ${w.lastName}`.trim();
          return (
            <option
              key={`dl-name-${w.id}`}
              value={fullName}
              label={`${w.position}${w.sstRoleTitle ? ` (${w.sstRoleTitle})` : ''}`}
            />
          );
        })}
        {defaultSstLeaderNameOnly && defaultSstLeaderNameOnly !== 'Responsable SG-SST' && (
          <option value={defaultSstLeaderNameOnly} label="Responsable SG-SST" />
        )}
        {defaultLegalRepNameOnly && defaultLegalRepNameOnly !== 'Representante Legal' && (
          <option value={defaultLegalRepNameOnly} label="Representante Legal" />
        )}
      </datalist>
    </>
  );
};

