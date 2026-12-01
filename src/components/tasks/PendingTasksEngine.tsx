'use client';

import React from 'react';
import { MyManagementModule } from './MyManagementModule';

export { MyManagementModule };

/**
 * Componente principal del Módulo 2: Mi Gestión (AGAE SOLUTIONS).
 * Reemplaza y expande el motor de tareas con la arquitectura operativa unificada,
 * interconectando estándares SG-SST, Plan Anual, ACPM, Documentos y Calendario.
 */
export const PendingTasksEngine: React.FC = () => {
  return <MyManagementModule />;
};

export default PendingTasksEngine;
