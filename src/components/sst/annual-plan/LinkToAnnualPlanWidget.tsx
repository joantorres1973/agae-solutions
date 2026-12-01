"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  AnnualPlanCategory,
  ActivityPeriodicity,
  LinkToAnnualPlanConfig,
} from "@/types/annual-work-plan";
import {
  ANNUAL_PLAN_CATEGORY_INFO,
  MONTH_SHORT_NAMES,
  PERIODICITY_OPTIONS,
  getSuggestedMonthsForPeriodicity,
  validateLegalPeriodicity,
  formatPeriodicityLabel,
} from "@/lib/annual-work-plan-mock";
import { useApp } from "@/lib/store";
import { MasterWorkerDropdown } from "@/components/workers/MasterWorkerDropdown";
import {
  Calendar,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Link2,
  Plus,
  Trash2,
  Bell,
  Mail,
  Target,
  DollarSign,
  Repeat,
} from "lucide-react";

interface LinkToAnnualPlanWidgetProps {
  defaultCategory: AnnualPlanCategory;
  activityTitle?: string;
  defaultStartDate?: string;
  defaultResponsible?: string;
  defaultPeriodicity?: ActivityPeriodicity;
  value: LinkToAnnualPlanConfig;
  onChange: (next: LinkToAnnualPlanConfig) => void;
  compact?: boolean;
}

export function createInitialPatLinkConfig(params?: {
  enabled?: boolean;
  periodicity?: ActivityPeriodicity;
  startDate?: string;
  responsibleName?: string;
  targetGoal?: string;
}): LinkToAnnualPlanConfig {
  const start = params?.startDate || new Date().toISOString().split("T")[0];
  const periodicity = params?.periodicity || "UNICA";
  const suggestedMonths = getSuggestedMonthsForPeriodicity(periodicity, start);

  return {
    enabled: params?.enabled ?? true,
    mode: "NEW",
    existingActivityId: "",
    periodicity,
    startDate: start,
    endDate: `${start.split("-")[0] || "2026"}-12-31`,
    scheduledMonths: suggestedMonths,
    customScheduledDates: [start],
    responsibleName: params?.responsibleName || "",
    resourcesHuman: "Equipo SST y Responsable del Proceso",
    resourcesTechnical: "Plataforma AGAE y Formatos Controlados",
    resourcesFinancial: 0,
    targetGoal: params?.targetGoal || "100% de ejecución y verificación documental",
    priority: "ALTA",
    emailNotificationEnabled: true,
  };
}

export const LinkToAnnualPlanWidget: React.FC<LinkToAnnualPlanWidgetProps> = ({
  defaultCategory,
  activityTitle = "",
  defaultStartDate,
  defaultResponsible,
  value,
  onChange,
  compact = false,
}) => {
  const { annualWorkPlanDocument, sstResponsible } = useApp();
  const [newCustomDate, setNewCustomDate] = useState<string>(
    defaultStartDate || new Date().toISOString().split("T")[0]
  );

  const planYear = annualWorkPlanDocument?.year || 2026;
  const activePatActivities = useMemo(() => {
    const all = (annualWorkPlanDocument?.activities || []).filter((a) => a.isActive);
    // Prioritize activities of the same category first
    return [
      ...all.filter((a) => a.category === defaultCategory),
      ...all.filter((a) => a.category !== defaultCategory),
    ];
  }, [annualWorkPlanDocument?.activities, defaultCategory]);

  // Sync default start date or responsible from parent form when they change
  useEffect(() => {
    let changed = false;
    const next = { ...value };

    if (defaultStartDate && defaultStartDate !== value.startDate) {
      next.startDate = defaultStartDate;
      if (value.periodicity === "UNICA" || value.periodicity === "PUNTUAL" || value.periodicity === "ANUAL") {
        const m = Math.max(1, Math.min(12, parseInt(defaultStartDate.split("-")[1] || "1", 10) || 1));
        next.scheduledMonths = [m];
      }
      if (value.customScheduledDates.length <= 1) {
        next.customScheduledDates = [defaultStartDate];
      }
      changed = true;
    }

    if (defaultResponsible && !value.responsibleName) {
      next.responsibleName = defaultResponsible;
      changed = true;
    } else if (!value.responsibleName && sstResponsible?.fullName) {
      next.responsibleName = `${sstResponsible.fullName} (Líder SG-SST)`;
      changed = true;
    }

    if (changed) {
      onChange(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultStartDate, defaultResponsible]);

  const legalValidation = useMemo(() => {
    return validateLegalPeriodicity(
      defaultCategory,
      value.periodicity,
      value.scheduledMonths.length,
      value.customScheduledDates.length,
      activityTitle
    );
  }, [
    defaultCategory,
    value.periodicity,
    value.scheduledMonths.length,
    value.customScheduledDates.length,
    activityTitle,
  ]);

  const handlePeriodicityChange = (newPeriodicity: ActivityPeriodicity) => {
    const suggested = getSuggestedMonthsForPeriodicity(newPeriodicity, value.startDate);
    onChange({
      ...value,
      periodicity: newPeriodicity,
      scheduledMonths: suggested,
      customScheduledDates:
        newPeriodicity === "PERSONALIZADA" && value.customScheduledDates.length === 0
          ? [value.startDate || new Date().toISOString().split("T")[0]]
          : value.customScheduledDates,
    });
  };

  const toggleMonth = (m: number) => {
    const exists = value.scheduledMonths.includes(m);
    const nextMonths = exists
      ? value.scheduledMonths.filter((x) => x !== m)
      : [...value.scheduledMonths, m].sort((a, b) => a - b);
    if (nextMonths.length === 0) return; // keep at least 1 month
    onChange({ ...value, scheduledMonths: nextMonths });
  };

  const addCustomDate = () => {
    if (!newCustomDate) return;
    if (value.customScheduledDates.includes(newCustomDate)) return;
    const nextDates = [...value.customScheduledDates, newCustomDate].sort();
    const nextMonths = Array.from(
      new Set(
        nextDates.map((d) =>
          Math.max(1, Math.min(12, parseInt(d.split("-")[1] || "1", 10) || 1))
        )
      )
    ).sort((a, b) => a - b);
    onChange({
      ...value,
      customScheduledDates: nextDates,
      scheduledMonths: nextMonths,
    });
  };

  const removeCustomDate = (dateToRemove: string) => {
    if (value.customScheduledDates.length <= 1) return;
    const nextDates = value.customScheduledDates.filter((d) => d !== dateToRemove);
    const nextMonths = Array.from(
      new Set(
        nextDates.map((d) =>
          Math.max(1, Math.min(12, parseInt(d.split("-")[1] || "1", 10) || 1))
        )
      )
    ).sort((a, b) => a - b);
    onChange({
      ...value,
      customScheduledDates: nextDates,
      scheduledMonths: nextMonths,
    });
  };

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 transition-all">
      {/* Cabecera / Switch Principal */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
            className="w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-950">
            <Link2 className="w-4 h-4 text-emerald-600" />
            Vincular al Plan Anual de Trabajo ({planYear})
          </span>
        </label>

        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-emerald-200 text-emerald-800">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          {ANNUAL_PLAN_CATEGORY_INFO[defaultCategory]?.shortLabel || "SG-SST"} • Est. 2.4.1
        </span>
      </div>

      {value.enabled && (
        <div className="mt-3 pt-3 border-t border-emerald-200/80 space-y-3">
          {/* 1. Modo: Actividad Nueva vs Existente en el Plan Anual */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...value, mode: "NEW" })}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                value.mode === "NEW"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Crear como Actividad Nueva en el Plan Anual
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  mode: "EXISTING",
                  existingActivityId:
                    value.existingActivityId || activePatActivities[0]?.id || "",
                })
              }
              className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                value.mode === "EXISTING"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Vincular a Actividad Ya Existente ({activePatActivities.length})
            </button>
          </div>

          {value.mode === "EXISTING" ? (
            <div className="bg-white rounded-lg p-3 border border-slate-200 space-y-2">
              <label className="block text-[11px] font-bold text-slate-700 uppercase">
                Seleccionar Actividad Existente en el Plan Anual ({planYear}) *
              </label>
              <select
                value={value.existingActivityId || ""}
                onChange={(e) =>
                  onChange({ ...value, existingActivityId: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Seleccione una actividad del Plan Anual --</option>
                {activePatActivities.map((act) => (
                  <option key={act.id} value={act.id}>
                    [{act.code}] {act.title} ({formatPeriodicityLabel(act.periodicity)} •{" "}
                    {ANNUAL_PLAN_CATEGORY_INFO[act.category]?.shortLabel})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500">
                La ejecución en este módulo alimentará automáticamente la ocurrencia del período correspondiente en la actividad seleccionada, sin duplicar registros ni marcar como cumplidas las demás fechas del año.
              </p>
            </div>
          ) : (
            <>
              {/* Referencia Legal de Periodicidad */}
              <div
                className={`rounded-lg p-2.5 border text-[11px] flex items-start gap-2 ${
                  legalValidation.isValid
                    ? "bg-white border-emerald-200 text-slate-700"
                    : "bg-amber-50 border-amber-300 text-amber-900"
                }`}
              >
                {legalValidation.isValid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900">
                    Referencia Normativa ({legalValidation.rule.legalBasis}):{" "}
                    <span className="text-emerald-700">
                      Mínimo sugerido/exigido:{" "}
                      {formatPeriodicityLabel(legalValidation.rule.minPeriodicity)}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-snug">
                    {legalValidation.rule.referenceText}
                  </p>
                  {!legalValidation.isValid && legalValidation.errorMessage && (
                    <p className="text-amber-800 font-bold mt-1">
                      ⚠️ {legalValidation.errorMessage}
                    </p>
                  )}
                </div>
              </div>

              {/* 2. Frecuencia, Fecha Inicial y Responsable */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                    <Repeat className="w-3 h-3 inline mr-1 text-emerald-600" />
                    Frecuencia de Ejecución *
                  </label>
                  <select
                    value={value.periodicity}
                    onChange={(e) =>
                      handlePeriodicityChange(e.target.value as ActivityPeriodicity)
                    }
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    {PERIODICITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                    <Calendar className="w-3 h-3 inline mr-1 text-emerald-600" />
                    Fecha Inicial Programada *
                  </label>
                  <input
                    type="date"
                    value={value.startDate}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      const suggested = getSuggestedMonthsForPeriodicity(
                        value.periodicity,
                        nextDate
                      );
                      onChange({
                        ...value,
                        startDate: nextDate,
                        scheduledMonths: suggested,
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                    Prioridad en el Plan Anual
                  </label>
                  <select
                    value={value.priority || "ALTA"}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        priority: e.target.value as "ALTA" | "MEDIA" | "BAJA",
                      })
                    }
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="ALTA">Alta (Crítica / Legal)</option>
                    <option value="MEDIA">Media (Preventiva)</option>
                    <option value="BAJA">Baja (Mejora)</option>
                  </select>
                </div>
              </div>

              {/* 3. Ocurrencias independientes según frecuencia */}
              {value.periodicity === "PERSONALIZADA" ? (
                <div className="bg-white rounded-lg p-2.5 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-slate-700">
                      Fechas Específicas de Ejecución ({value.customScheduledDates.length} ocurrencias independientes)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={newCustomDate}
                      onChange={(e) => setNewCustomDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={addCustomDate}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar Fecha
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {value.customScheduledDates.map((d, idx) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-900 border border-emerald-200"
                      >
                        #{idx + 1}: {d}
                        {value.customScheduledDates.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeCustomDate(d)}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-lg p-2.5 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-slate-700">
                      Meses Programados en el Cronograma Anual ({value.scheduledMonths.length} ejecuciones independientes)
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      Cada período crea una ejecución independiente
                    </span>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
                    {MONTH_SHORT_NAMES.map((mName, idx) => {
                      const mNum = idx + 1;
                      const active = value.scheduledMonths.includes(mNum);
                      return (
                        <button
                          key={mName}
                          type="button"
                          onClick={() => toggleMonth(mNum)}
                          className={`py-1.5 rounded-md text-[10px] font-extrabold border transition-all ${
                            active
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                              : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {mName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Responsable, Recursos y Meta */}
              {!compact && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white rounded-lg p-2.5 border border-slate-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                      Responsable Asignado en PAT
                    </label>
                    <MasterWorkerDropdown
                      value={value.responsibleName}
                      onChange={(val) =>
                        onChange({
                          ...value,
                          responsibleName: val,
                        })
                      }
                      placeholder="Seleccionar responsable..."
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                      <Target className="w-3 h-3 inline mr-1 text-emerald-600" />
                      Meta / Criterio de Verificación
                    </label>
                    <input
                      type="text"
                      value={value.targetGoal || ""}
                      onChange={(e) =>
                        onChange({ ...value, targetGoal: e.target.value })
                      }
                      placeholder="Ej. 100% ejecutado con soporte firmado"
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                      <DollarSign className="w-3 h-3 inline mr-1 text-emerald-600" />
                      Recursos / Presupuesto ($ COP)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={value.resourcesFinancial ?? 0}
                      onChange={(e) =>
                        onChange({
                          ...value,
                          resourcesFinancial: Number(e.target.value) || 0,
                        })
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* 5. Alertas en Calendario y Correo */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5 font-medium">
              <Bell className="w-3.5 h-3.5 text-emerald-600" />
              Sincroniza recordatorios en Calendario AGAE, alertas de vencimiento y estado de cierre real.
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={value.emailNotificationEnabled ?? true}
                onChange={(e) =>
                  onChange({
                    ...value,
                    emailNotificationEnabled: e.target.checked,
                  })
                }
                className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600"
              />
              <Mail className="w-3.5 h-3.5 text-emerald-600" />
              Notificar al responsable por correo
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
