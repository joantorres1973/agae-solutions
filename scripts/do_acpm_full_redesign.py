# scripts/do_acpm_full_redesign.py
import sys

source_path = 'src/components/acpm/AcpmEngine.tsx'

with open(source_path, 'r', encoding='utf-8') as f:
    text = f.read()

start_marker = "  return (\n    <div className=\"space-y-5 animate-in fade-in duration-300\">"
end_marker = "      ) : (\n        /* Findings list view & Central Triage Workspace */"

start_idx = text.find(start_marker)
end_idx = text.find(end_marker)

if start_idx == -1:
    print("Error: start_marker not found")
    sys.exit(1)

if end_idx == -1:
    print("Error: end_marker not found")
    sys.exit(1)

replacement_jsx = '''  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* 1. Breadcrumbs */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <Home className="w-3.5 h-3.5 text-slate-400" />
          <span>Gestión del SG-SST</span>
          <ChevronRight className="w-3 h-3 text-slate-300" />
          <span className="font-semibold text-slate-700">ACPM & Hallazgos</span>
        </div>

        {/* Toggle para Hallazgos Transversales */}
        <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTabSub('ACTIONS')}
            className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
              activeTabSub === 'ACTIONS'
                ? 'bg-white text-teal-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Matriz ACPM ({acpmActions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTabSub('FINDINGS')}
            className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
              activeTabSub === 'FINDINGS'
                ? 'bg-white text-teal-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Hallazgos Transversales ({findings.length})
          </button>
        </div>
      </div>

      {/* 2. Main Title Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-200/80 flex items-center justify-center text-teal-700 shadow-xs shrink-0">
            <FileText className="w-6 h-6 text-teal-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Matriz ACPM & Motor de Hallazgos
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Gestión integral de Acciones Correctivas, Preventivas y de Mejora. Trazabilidad desde el origen hasta el cierre verificado.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setShowVersionHistoryModal(true)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <FileCheck className="w-3.5 h-3.5 text-slate-600" />
            <span>Historial de versiones</span>
          </button>

          <button
            type="button"
            onClick={() => exportAcpmExcel({ actions: filteredAcpm, organization })}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            title="Descargar matriz en Excel oficial .xlsx"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Exportar Excel</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 rounded-xl bg-[#00897b] hover:bg-[#00796b] text-white text-xs font-bold shadow-sm shadow-teal-700/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Nueva ACPM</span>
          </button>
        </div>
      </div>

      {activeTabSub === 'ACTIONS' ? (
        <div className="space-y-4">
          {/* 3. Cuatro Indicadores Superiores (KPI Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total hallazgos */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5 text-sky-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">Total hallazgos</span>
                <span className="text-2xl font-black text-slate-900 tracking-tight leading-none mt-1 block">
                  {kpiTotal}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterModule('ALL');
                    setFilterStage('ALL');
                    setFilterStatus('ALL');
                    setAcpmSearch('');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-800 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver todos</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Card 2: Vencidos */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertOctagon className="w-5 h-5 text-rose-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">Vencidos</span>
                <span className="text-2xl font-black text-rose-600 tracking-tight leading-none mt-1 block">
                  {kpiOverdue}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('VENCIDAS');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-rose-700 hover:text-rose-800 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver vencidos</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Card 3: En ejecución */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">En ejecución</span>
                <span className="text-2xl font-black text-amber-700 tracking-tight leading-none mt-1 block">
                  {kpiInExecution}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('EN_EJECUCION');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-amber-800 hover:text-amber-900 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver en ejecución</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Card 4: Cerrados (eficaces) */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">Cerrados (eficaces)</span>
                <span className="text-2xl font-black text-emerald-700 tracking-tight leading-none mt-1 block">
                  {kpiClosed}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('CERRADA');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver cerrados</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* 4. Barra de Búsqueda y Filtros */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={acpmSearch}
                onChange={(e) => {
                  setAcpmSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar código, hallazgo, módulo de origen..."
                className="w-full pl-9 pr-8 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
              />
              {acpmSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setAcpmSearch('');
                    setCurrentPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={filterModule}
              onChange={(e) => {
                setFilterModule(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 text-slate-700 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
            >
              <option value="ALL">Todos los módulos</option>
              <option value="SST">SST (Seguridad y Salud)</option>
              <option value="ENVIRONMENTAL">Ambiental</option>
              <option value="PESV">Vial (PESV)</option>
              <option value="ISO_9001">Calidad / ISO</option>
            </select>

            <select
              value={filterStage}
              onChange={(e) => {
                setFilterStage(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 text-slate-700 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
            >
              <option value="ALL">Todas las etapas PHVA</option>
              <option value="ANALISIS">1. Análisis de causa</option>
              <option value="PLAN_ACCION">2. Plan de acción</option>
              <option value="EJECUCION">3. Ejecución</option>
              <option value="VERIFICACION">4. Verificación de eficacia</option>
              <option value="CIERRE">5. Cierre formal</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 text-slate-700 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
            >
              <option value="ALL">Todos los estados</option>
              <option value="ABIERTA">Abierta</option>
              <option value="EN_EJECUCION">En ejecución</option>
              <option value="PENDIENTE_VERIFICACION">En verificación</option>
              <option value="CERRADA">Cerrada (Eficaz)</option>
              <option value="VENCIDAS">Vencida</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setAcpmSearch('');
                setFilterModule('ALL');
                setFilterStage('ALL');
                setFilterStatus('ALL');
                setCurrentPage(1);
              }}
              className="px-3 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
              title="Restablecer filtros"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Limpiar</span>
            </button>
          </div>

          {/* 5. Central Layout: Spreadsheet Table + Detail Side Panel */}
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            {/* Left: Central Spreadsheet Table */}
            <div className={`transition-all duration-300 ${
              isSidePanelOpen && selectedAcpm
                ? 'w-full lg:w-[calc(100%-440px)] xl:w-[calc(100%-480px)]'
                : 'w-full'
            } bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                      <th className="py-3 px-3.5 whitespace-nowrap">Código</th>
                      <th className="py-3 px-3.5 whitespace-nowrap min-w-[220px]">Hallazgo / Descripción</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Origen</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Módulo</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Responsable</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Fecha límite</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Etapa PHVA</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Estado</th>
                      <th className="py-3 px-2 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedAcpm.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500 text-xs">
                          No se encontraron acciones ACPM con los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      paginatedAcpm.map((action) => {
                        const isSelected = selectedAcpm?.id === action.id && isSidePanelOpen;
                        const dueStatus = getAcpmDueDateStatus(action);
                        const stage = getAcpmStage(action);
                        const isOverdue = dueStatus.isOverdue || action.status === 'VENCIDA';

                        return (
                          <tr
                            key={action.id}
                            onClick={() => {
                              setSelectedAcpmId(action.id);
                              setIsSidePanelOpen(true);
                            }}
                            className={`transition-colors cursor-pointer group ${
                              isSelected
                                ? 'bg-teal-50/50 relative border-l-4 border-l-teal-600'
                                : 'hover:bg-slate-50/80'
                            }`}
                          >
                            {/* Código */}
                            <td className="py-3 px-3.5 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                              {action.code}
                            </td>

                            {/* Hallazgo / Descripción */}
                            <td className="py-3 px-3.5 text-xs text-slate-800 font-medium">
                              <div className="line-clamp-2" title={action.title}>
                                {action.title}
                              </div>
                            </td>

                            {/* Origen */}
                            <td className="py-3 px-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedAcpmId(action.id);
                                  setShowOriginModal(true);
                                }}
                                className="hover:text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                                title="Consultar origen y trazabilidad"
                              >
                                <span>{action.originEntityCode || action.findingCode || 'Directo'}</span>
                              </button>
                            </td>

                            {/* Módulo */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              {action.originModule === 'SST' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                                  SST
                                </span>
                              )}
                              {action.originModule === 'ENVIRONMENTAL' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Ambiental
                                </span>
                              )}
                              {action.originModule === 'PESV' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                  Vial
                                </span>
                              )}
                              {action.originModule === 'ISO_9001' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  Calidad
                                </span>
                              )}
                            </td>

                            {/* Responsable */}
                            <td className="py-3 px-3.5 text-xs text-slate-700 font-medium whitespace-nowrap">
                              {formatShortResponsible(action.responsibleName)}
                            </td>

                            {/* Fecha límite */}
                            <td className={`py-3 px-3.5 font-mono text-xs whitespace-nowrap ${
                              isOverdue ? 'text-rose-600 font-bold' : 'text-slate-600 font-medium'
                            }`}>
                              {action.dueDate}
                            </td>

                            {/* Etapa PHVA */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              {stage === 'VERIFICACION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fff8e6] text-[#b45309] border border-[#fde68a]">
                                  Verificación
                                </span>
                              )}
                              {stage === 'EJECUCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fff3eb] text-[#c2410c] border border-[#fed7aa] inline-flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c]"></span>
                                  Ejecución
                                </span>
                              )}
                              {stage === 'PLAN_ACCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]">
                                  Plan de acción
                                </span>
                              )}
                              {stage === 'ANALISIS' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fef2f2] text-[#dc2626] border border-[#fecaca]">
                                  Análisis de causa
                                </span>
                              )}
                              {stage === 'CIERRE' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0]">
                                  Cierre formal
                                </span>
                              )}
                            </td>

                            {/* Estado */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              {action.status === 'CERRADA' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] inline-flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                                  Cerrada
                                </span>
                              )}
                              {action.status === 'EN_EJECUCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fff7ed] text-[#ea580c] border border-[#fed7aa]">
                                  En ejecución
                                </span>
                              )}
                              {action.status === 'ABIERTA' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]">
                                  Abierta
                                </span>
                              )}
                              {(action.status === 'VENCIDA' || (action.status !== 'CERRADA' && isOverdue)) && action.status !== 'EN_EJECUCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fef2f2] text-[#dc2626] border border-[#fecaca]">
                                  Vencida
                                </span>
                              )}
                              {action.status === 'PENDIENTE_VERIFICACION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fefce8] text-[#ca8a04] border border-[#fef08a]">
                                  En verificación
                                </span>
                              )}
                              {action.status === 'REABIERTA' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  Reabierta
                                </span>
                              )}
                            </td>

                            {/* Opciones (3 puntos ⋮) */}
                            <td className="py-3 px-2 text-center relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuAcpmId(openMenuAcpmId === action.id ? null : action.id);
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {/* Dropdown menu */}
                              {openMenuAcpmId === action.id && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-2 top-8 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-20 text-left text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAcpmId(action.id);
                                      setIsSidePanelOpen(true);
                                      setSidePanelTab('DETALLE');
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-teal-600" />
                                    <span>Ver detalle completo</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAcpmId(action.id);
                                      setIsSidePanelOpen(true);
                                      setSidePanelTab('PHVA');
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Flujo PHVA & Causa</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      openVerifyModalForAcpm(action);
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Verificar eficacia & cierre</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAcpmId(action.id);
                                      setShowOriginModal(true);
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
                                    <span>Ver reporte origen</span>
                                  </button>
                                  <div className="border-t border-slate-100 my-1"></div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditOpenDate(action.openDate || '2024-10-15');
                                      setEditExecutionDate(action.executionDate || '');
                                      setEditDueDate(action.dueDate || '2024-11-30');
                                      setEditDateReason('');
                                      setSelectedAcpmId(action.id);
                                      setShowDatesModal(true);
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Gestionar fechas</span>
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Footer / Paginación */}
              <div className="p-3.5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
                <div>
                  Mostrando <strong className="text-slate-800">{totalResults === 0 ? 0 : startIndex + 1}</strong> a <strong className="text-slate-800">{endIndex}</strong> de <strong className="text-slate-800">{totalResults}</strong> resultados
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`w-7 h-7 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          currentPage === page
                            ? 'bg-teal-600 text-white shadow-xs font-bold'
                            : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {page}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-white border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
                  >
                    <option value={10}>10 por página</option>
                    <option value={25}>25 por página</option>
                    <option value={50}>50 por página</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Right: Detail Side Panel (Drawer) */}
            {isSidePanelOpen && selectedAcpm && (
              <div className="w-full lg:w-[420px] xl:w-[460px] shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-4">
                {/* Header Side Panel */}
                <div className="border-b border-slate-200/80 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {selectedAcpm.code}
                      </span>
                      <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                        {selectedAcpm.originModule}
                      </span>
                      {selectedAcpm.status === 'CERRADA' ? (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-300">
                          CERRADA (EFICAZ)
                        </span>
                      ) : selectedAcpm.status === 'EN_EJECUCION' ? (
                        <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-300">
                          EN EJECUCIÓN
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-300">
                          {selectedAcpm.status}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsSidePanelOpen(false)}
                      className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                      title="Cerrar panel lateral"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mt-2 line-clamp-2">
                    {selectedAcpm.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    Requisito: {selectedAcpm.associatedRequirement}
                  </p>

                  {/* Tabs del Side Panel */}
                  <div className="flex items-center gap-4 mt-3 border-b border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('DETALLE')}
                      className={`pb-2 transition-all cursor-pointer ${
                        sidePanelTab === 'DETALLE'
                          ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Detalle
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('PHVA')}
                      className={`pb-2 transition-all cursor-pointer ${
                        sidePanelTab === 'PHVA'
                          ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Flujo PHVA
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('EVIDENCIAS')}
                      className={`pb-2 transition-all cursor-pointer flex items-center gap-1 ${
                        sidePanelTab === 'EVIDENCIAS'
                          ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <span>Evidencias</span>
                      {selectedAcpm.evidences && selectedAcpm.evidences.length > 0 && (
                        <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-700 text-[10px] flex items-center justify-center font-bold">
                          {selectedAcpm.evidences.length}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('TRAZABILIDAD')}
                      className={`pb-2 transition-all cursor-pointer ${
                        sidePanelTab === 'TRAZABILIDAD'
                          ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Trazabilidad
                    </button>
                  </div>
                </div>

                {/* Contenido según Tab del Side Panel */}
                {sidePanelTab === 'DETALLE' && (
                  <div className="space-y-3.5">
                    {/* Flujo PHVA (5 etapas) Stepper Header */}
                    <div>
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1 mb-2.5">
                        <ChevronRight className="w-3.5 h-3.5 text-teal-600" />
                        <span>Flujo PHVA (5 etapas)</span>
                      </div>

                      {/* 5 Connected Steps Horizontal Stepper */}
                      {(() => {
                        const currentStage = getAcpmStage(selectedAcpm);
                        const stageOrder = ['ANALISIS', 'PLAN_ACCION', 'EJECUCION', 'VERIFICACION', 'CIERRE'];
                        const currentIdx = stageOrder.indexOf(currentStage);
                        const isClosed = selectedAcpm.status === 'CERRADA';

                        const steps = [
                          { num: 1, label: 'Análisis de causa' },
                          { num: 2, label: 'Plan de acción' },
                          { num: 3, label: 'Ejecución' },
                          { num: 4, label: 'Verificación de eficacia' },
                          { num: 5, label: 'Cierre formal' }
                        ];

                        return (
                          <div className="relative pb-2">
                            {/* Línea conectora base */}
                            <div className="absolute top-3.5 left-4 right-4 h-0.5 bg-slate-200 -z-0"></div>
                            {/* Línea conectora activa */}
                            <div
                              className="absolute top-3.5 left-4 h-0.5 bg-teal-600 -z-0 transition-all duration-300"
                              style={{
                                width: isClosed ? 'calc(100% - 32px)' : `${Math.min(100, (currentIdx / 4) * 100)}%`
                              }}
                            ></div>

                            <div className="flex items-start justify-between relative z-10">
                              {steps.map((st, idx) => {
                                const isDone = isClosed || currentIdx > idx;
                                const isCurrent = !isClosed && currentIdx === idx;

                                return (
                                  <div key={st.num} className="flex flex-col items-center text-center w-14">
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                      isDone
                                        ? 'bg-teal-700 text-white shadow-xs'
                                        : isCurrent
                                        ? 'bg-teal-600 text-white ring-4 ring-teal-100 shadow-sm'
                                        : 'bg-white border-2 border-slate-300 text-slate-400'
                                    }`}>
                                      {isDone ? (
                                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                                      ) : (
                                        st.num
                                      )}
                                    </div>
                                    <span className={`text-[9px] mt-1 leading-tight ${
                                      isDone || isCurrent ? 'text-teal-950 font-bold' : 'text-slate-400'
                                    }`}>
                                      {st.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Card de Estado de Eficacia */}
                    {selectedAcpm.status === 'CERRADA' ? (
                      <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-emerald-950">Acción cerrada como eficaz</h4>
                          <p className="text-[11px] text-emerald-800 mt-0.5">Se verificó la implementación y eficacia de la acción.</p>
                          <p className="text-[10px] text-emerald-700 mt-0.5">
                            Fecha de cierre: {selectedAcpm.verifiedAt ? selectedAcpm.verifiedAt.split(' ')[0] : '2024-11-20'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start justify-between gap-2 text-xs">
                        <div>
                          <h4 className="font-bold text-slate-800">
                            Estado: {selectedAcpm.status === 'EN_EJECUCION' ? 'En ejecución operativa' : selectedAcpm.status}
                          </h4>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Fecha límite programada: <strong className="font-mono text-slate-900">{selectedAcpm.dueDate}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSidePanelTab('PHVA')}
                          className="text-xs font-bold text-teal-700 hover:text-teal-800 underline shrink-0 cursor-pointer"
                        >
                          Avanzar etapa →
                        </button>
                      </div>
                    )}

                    {/* Sección Información General */}
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <h4 className="text-xs font-bold text-slate-900">Información general</h4>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-slate-400" />
                            <span>Código</span>
                          </span>
                          <span className="font-mono font-bold text-slate-900">{selectedAcpm.code}</span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                            <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
                            <span>Hallazgo</span>
                          </span>
                          <p className="text-right text-[11px] text-slate-800 font-medium max-w-[260px] line-clamp-3" title={selectedAcpm.correctiveAction}>
                            {selectedAcpm.correctiveAction}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <GitFork className="w-3.5 h-3.5 text-slate-400" />
                            <span>Origen</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowOriginModal(true)}
                            className="text-teal-700 hover:underline flex items-center gap-1 font-mono font-bold cursor-pointer"
                          >
                            <span>{selectedAcpm.originEntityCode || selectedAcpm.findingCode || 'REP-2026-010'}</span>
                            <span className="text-[10px] text-slate-500 font-normal">
                              ({selectedAcpm.originType || (selectedAcpm.findingCode?.startsWith('REP-') ? 'Reporte QR Trabajador' : 'Auditoría')})
                            </span>
                            <ExternalLink className="w-3 h-3 text-teal-600" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-slate-400" />
                            <span>Módulo</span>
                          </span>
                          <span className="font-semibold text-slate-800">{selectedAcpm.originModule}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                            <span>Responsable</span>
                          </span>
                          <span className="font-semibold text-slate-800">{selectedAcpm.responsibleName}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Fecha apertura</span>
                          </span>
                          <span className="font-mono text-slate-700">{selectedAcpm.openDate || '2024-10-15'}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                            <span>Fecha límite</span>
                          </span>
                          <span className={`font-mono font-bold ${
                            getAcpmDueDateStatus(selectedAcpm).isOverdue || selectedAcpm.status === 'VENCIDA'
                              ? 'text-rose-600'
                              : 'text-slate-800'
                          }`}>
                            {selectedAcpm.dueDate}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>Fecha cierre</span>
                          </span>
                          <span className="font-mono text-slate-700">
                            {selectedAcpm.verifiedAt ? selectedAcpm.verifiedAt.split(' ')[0] : (selectedAcpm.status === 'CERRADA' ? '2024-11-20' : 'Pendiente')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                            <span>Estado</span>
                          </span>
                          {selectedAcpm.status === 'CERRADA' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] inline-flex items-center gap-1">
                              <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                              Cerrada (Eficaz)
                            </span>
                          ) : (
                            getStatusBadge(selectedAcpm.status)
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Botones de acción inferiores */}
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowOriginModal(true)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        <span>Ver reporte origen</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditOpenDate(selectedAcpm.openDate || '2024-10-15');
                          setEditExecutionDate(selectedAcpm.executionDate || '');
                          setEditDueDate(selectedAcpm.dueDate || '2024-11-30');
                          setEditDateReason('');
                          setShowDatesModal(true);
                        }}
                        className="flex-1 px-4 py-2 rounded-xl bg-[#00897b] hover:bg-[#00796b] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm shadow-teal-700/20 cursor-pointer"
                      >
                        <span>Editar ACPM</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Tab: Flujo PHVA Detallado */}
                {sidePanelTab === 'PHVA' && (
                  <div className="space-y-3.5 text-xs">
                    {/* Botones de avance de etapa */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <span className="font-bold text-slate-800 block text-[11px]">Transición de etapa PHVA:</span>
                      <div className="flex flex-wrap gap-2">
                        {selectedAcpm.status !== 'CERRADA' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openCauseModalForAcpm(selectedAcpm)}
                              className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] cursor-pointer"
                            >
                              Editar Causa Raíz
                            </button>
                            <button
                              type="button"
                              onClick={() => openVerifyModalForAcpm(selectedAcpm)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Verificar Eficacia</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReopenReason('');
                              setReopenDueDate(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
                              setShowReopenModal(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCcw className="w-3.5 h-3.5" />
                            <span>Reabrir por No Eficacia</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Metodología Causa Raíz */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Método: {selectedAcpm.causeAnalysisMethod === '5_WHY' ? '5 Porqués' : 'Ishikawa 6M'}
                        </span>
                        {selectedAcpm.causeValidated && (
                          <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            Validado
                          </span>
                        )}
                      </div>

                      {/* Lista de Porqués o Ishikawa */}
                      {selectedAcpm.whysAnalysis ? (
                        <div className="space-y-1 text-[11px] text-slate-700">
                          <p><strong>1:</strong> {selectedAcpm.whysAnalysis.why1}</p>
                          <p><strong>2:</strong> {selectedAcpm.whysAnalysis.why2}</p>
                          <p><strong>3:</strong> {selectedAcpm.whysAnalysis.why3}</p>
                          <p><strong>4:</strong> {selectedAcpm.whysAnalysis.why4}</p>
                          <p><strong>5 (Raíz):</strong> {selectedAcpm.whysAnalysis.why5}</p>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-600">
                          {selectedAcpm.rootCauses?.join(' | ') || 'Investigación de causa completada.'}
                        </p>
                      )}

                      <div className="p-2 rounded-lg bg-white border border-teal-200 text-teal-950 font-medium text-[11px]">
                        <strong>Causa Raíz Conclusiva:</strong> {selectedAcpm.whysAnalysis?.rootCauseConclusion || 'Falla en el control operacional preventivo.'}
                      </div>
                    </div>

                    {/* Medidas Inmediata y Correctiva */}
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Acción Inmediata (Corrección)</span>
                        <p className="text-slate-800 text-xs mt-0.5">{selectedAcpm.immediateAction}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Acción Correctiva (Causa Raíz)</span>
                        <p className="text-slate-800 text-xs mt-0.5">{selectedAcpm.correctiveAction}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab: Evidencias */}
                {sidePanelTab === 'EVIDENCIAS' && (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">
                        Evidencias de cumplimiento ({selectedAcpm.evidences ? selectedAcpm.evidences.length : 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNewEvidenceCategory('EJECUCION');
                          setShowEvidenceModal(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Cargar evidencia</span>
                      </button>
                    </div>

                    {selectedAcpm.evidences && selectedAcpm.evidences.length > 0 ? (
                      <div className="space-y-2">
                        {selectedAcpm.evidences.map((evi) => (
                          <div key={evi.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 block truncate">{evi.title}</span>
                              <span className="text-[10px] text-slate-500">
                                {evi.category || 'EJECUCION'} • {evi.uploadedAt || '2024-11-18'}
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                              {evi.type}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        No hay evidencias adjuntas aún.
                      </div>
                    )}
                  </div>
                )}

                {/* Tab: Trazabilidad */}
                {sidePanelTab === 'TRAZABILIDAD' && (
                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200">
                      <span className="font-bold text-sky-950 block text-[11px] mb-1">Origen Vinculado:</span>
                      <p className="text-slate-700 text-[11px]">
                        Código: <strong className="font-mono text-sky-900">{selectedAcpm.originEntityCode || selectedAcpm.findingCode || 'REP-2026-010'}</strong>
                      </p>
                      <p className="text-slate-600 text-[10px] mt-0.5">
                        Trazabilidad inmutable sin duplicación de registros (Dec. 1072 Art. 2.2.4.6.33).
                      </p>
                    </div>

                    <div className="space-y-2">
                      <span className="font-bold text-slate-800 block text-[11px]">Historial de cambios:</span>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {(selectedAcpm.history || []).map((h, i) => (
                          <div key={h.id || i} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                            <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5">
                              <span>{h.userName}</span>
                              <span>{h.timestamp}</span>
                            </div>
                            <p className="text-slate-700">{h.action}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
'''

new_text = text[:start_idx] + replacement_jsx + text[end_idx:]

# Also append the Version History Modal right before the last closing tags
modal_marker = "{showCauseModal && selectedAcpm && ("
modal_idx = new_text.find(modal_marker)

version_modal_code = '''      {/* Modal: Historial de Versiones de la Matriz ACPM */}
      {showVersionHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
                  <FileCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Historial de Versiones & Control Documental</h3>
                  <p className="text-xs text-slate-500">Matriz ACPM | Decreto 1072/15 Art. 2.2.4.6.33 y Res. 0312/19</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVersionHistoryModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 max-h-[380px] overflow-y-auto pr-1">
              <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200">
                <div className="flex items-center justify-between font-bold text-teal-950 mb-1">
                  <span>Versión 4.0 (Vigente 2026)</span>
                  <span className="px-2 py-0.5 rounded bg-teal-600 text-white text-[10px]">Aprobada COPASST</span>
                </div>
                <p className="text-[11px] text-teal-900">
                  Rediseño visual integral tipo hoja de cálculo con panel lateral interactivo PHVA (5 etapas). Integración bidireccional inmutable con reportes QR de trabajadores, inspecciones locativas y matriz legal sin duplicar registros.
                </p>
                <div className="text-[10px] text-teal-800/80 mt-1 flex items-center justify-between">
                  <span>Responsable: Ing. Marcela Rincón (Especialista HSEQ)</span>
                  <span>Fecha: 2026-03-29</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                  <span>Versión 3.1</span>
                  <span className="text-[10px] text-slate-500">2025-10-15</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Implementación de metodologías obligatorias 5 Porqués e Ishikawa 6M con validación explícita por responsable de área antes del cierre.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                  <span>Versión 3.0</span>
                  <span className="text-[10px] text-slate-500">2025-04-10</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Inmutabilidad de fechas de vencimiento y requerimiento de justificación técnica formal para reprogramaciones.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                  <span>Versión 2.0</span>
                  <span className="text-[10px] text-slate-500">2024-01-20</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Estructuración inicial de la Matriz ACPM bajo ISO 45001 y Decreto 1072 de 2015.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowVersionHistoryModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      '''

new_text = new_text[:modal_idx] + version_modal_code + new_text[modal_idx:]

with open(source_path, 'w', encoding='utf-8') as f:
    f.write(new_text)
print("Redesign applied successfully to AcpmEngine.tsx")
