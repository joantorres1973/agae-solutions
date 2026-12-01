'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RotateCcw, ArrowLeft } from 'lucide-react';

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('GlobalRouteError:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f7fb] p-6">
      <div className="max-w-lg w-full bg-white border border-rose-200 rounded-3xl shadow-sm p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold text-slate-900">
            Se presentó una inconsistencia temporal al cargar la vista
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            La información de su empresa está protegida. Puede reintentar la carga o volver al tablero principal.
          </p>
          {error?.message && (
            <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-mono text-slate-700 text-left overflow-x-auto">
              {error.message}
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reintentar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.location.href = '/?vista=app';
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Inicio</span>
          </button>
        </div>
      </div>
    </div>
  );
}
