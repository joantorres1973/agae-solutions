'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useAuth, saveProvisionedAccount, deleteProvisionedAccount, getProvisionedAccounts } from '@/lib/auth';
import { authHeaders } from '@/lib/auth-token';
import { ModuleType } from '@/types';
import { SST_PROCESSES_CATALOG } from '@/types/sst-processes';
import {
  Users,
  UserCheck,
  UserPlus,
  Shield,
  ShieldCheck,
  Key,
  Copy,
  Check,
  Edit2,
  Trash2,
  Search,
  Filter,
  Lock,
  Mail,
  Briefcase,
  Building,
  CheckCircle2,
  X,
  RefreshCw,
  Eye,
  EyeOff,
  Share2,
  AlertTriangle,
  HardHat,
  Leaf,
  Car,
  Award,
  KeyRound
} from 'lucide-react';
import { sendCredentialsByEmail } from '@/lib/auth-email-service';
import { ChangePasswordModal } from '@/components/portal/ChangePasswordModal';

export type UserPermissionLevel = 'TOTAL' | 'EDICION' | 'OPERATIVO' | 'AUDITORIA' | 'LECTURA';

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  username: string;
  jobTitle: string;
  role: string;
  permissionLevel: UserPermissionLevel;
  customPermissionsLabel?: string;
  allowedModules: ModuleType[];
  status: 'ACTIVO' | 'INACTIVO';
  isPrimaryAdmin?: boolean;
  temporaryPassword?: string;
  notes?: string;
  createdAt: string;
}

const STORAGE_KEY = 'agae_system_users_v2';

const ROLE_PRESETS = [
  {
    name: 'Gerente General / Representante Legal',
    defaultJob: 'Gerente General',
    level: 'TOTAL' as UserPermissionLevel,
    label: 'Total (Aprobación & Dirección General)',
    modules: ['SST', 'ENVIRONMENTAL', 'PESV', 'ISO_9001', 'ISO_14001', 'ISO_45001'] as ModuleType[],
    description: 'Aprobación de presupuestos, política HSEQ, asignación de recursos y revisión gerencial.'
  },
  {
    name: 'Líder HSEQ / Profesional SST',
    defaultJob: 'Responsable SG-SST',
    level: 'TOTAL' as UserPermissionLevel,
    label: 'Total (Lectura / Escritura / Aprobación Técnica)',
    modules: ['SST', 'ENVIRONMENTAL', 'PESV', 'ISO_9001', 'ISO_14001', 'ISO_45001'] as ModuleType[],
    description: 'Gestión técnica completa, matrices legales, planes anuales, investigaciones e indicadores.'
  },
  {
    name: 'Auditor Interno / Calidad',
    defaultJob: 'Auditor de Sistemas de Gestión',
    level: 'AUDITORIA' as UserPermissionLevel,
    label: 'Auditoría & Hallazgos',
    modules: ['SST', 'ISO_9001', 'ISO_14001', 'ISO_45001'] as ModuleType[],
    description: 'Evaluación de estándares, registro de no conformidades y seguimiento de planes ACPM.'
  },
  {
    name: 'Presidente / Secretario COPASST',
    defaultJob: 'Representante COPASST',
    level: 'OPERATIVO' as UserPermissionLevel,
    label: 'Inspecciones & Actas COPASST',
    modules: ['SST'] as ModuleType[],
    description: 'Diligenciamiento de actas mensuales, inspecciones de seguridad y recomendaciones preventivas.'
  },
  {
    name: 'Comité de Convivencia Laboral (COCOLA)',
    defaultJob: 'Miembro COCOLA',
    level: 'OPERATIVO' as UserPermissionLevel,
    label: 'Actas & Casos Confidenciales',
    modules: ['SST'] as ModuleType[],
    description: 'Gestión reservada de quejas, reuniones trimestrales y acuerdos de convivencia laboral.'
  },
  {
    name: 'Coordinador de Brigada / Emergencias',
    defaultJob: 'Brigadista / Coordinador',
    level: 'OPERATIVO' as UserPermissionLevel,
    label: 'Inspección de Emergencias',
    modules: ['SST'] as ModuleType[],
    description: 'Inspección de extintores, botiquines, camillas, simulacros y plan de emergencias.'
  },
  {
    name: 'Supervisor de Operaciones / Jefe de Área',
    defaultJob: 'Supervisor de Área / Producción',
    level: 'EDICION' as UserPermissionLevel,
    label: 'Gestión Operativa & Reportes',
    modules: ['SST', 'PESV', 'ENVIRONMENTAL'] as ModuleType[],
    description: 'Reporte de actos y condiciones inseguras, permisos de trabajo de alto riesgo y seguimiento.'
  },
  {
    name: 'Consultor Externo / Asesor HSEQ',
    defaultJob: 'Consultor SST con Licencia',
    level: 'TOTAL' as UserPermissionLevel,
    label: 'Acompañamiento Técnico Especializado',
    modules: ['SST', 'ENVIRONMENTAL', 'PESV', 'ISO_9001'] as ModuleType[],
    description: 'Asesoría profesional externa para implementación y auditoría de estándares mínimos.'
  },
  {
    name: 'Personalizado',
    defaultJob: '',
    level: 'EDICION' as UserPermissionLevel,
    label: 'Permisos a la Medida',
    modules: ['SST'] as ModuleType[],
    description: 'Configura manualmente el cargo, rol, nivel de autorización y módulos con acceso.'
  }
];

export const UserAccessManagement: React.FC = () => {
  const { organization, characterization, showNotification, updateSstResponsible, sstResponsible } = useApp();
  const { user, updateUser } = useAuth();

  const allSstToolIds = useMemo(
    () => SST_PROCESSES_CATALOG.flatMap(p => p.tools.map(t => t.id)),
    []
  );
  const allSidebarIds = useMemo(
    () => [
      { id: 'mi-gestion', label: 'Mi Agenda' },
      { id: 'trabajadores', label: 'Trabajadores' },
      { id: 'riesgos', label: 'Riesgos' },
      { id: 'inspecciones', label: 'Inspecciones' },
      { id: 'reportes', label: 'Reportes' },
      { id: 'acpm', label: 'Acciones (ACPM)' },
      { id: 'documentos', label: 'Listado Maestro' },
      { id: 'activos', label: 'Activos' },
      { id: 'capacitacion', label: 'Capacitación' },
      { id: 'indicadores', label: 'Indicadores' },
      { id: 'configuracion', label: 'Configuración' }
    ],
    []
  );
  const [serverRequests, setServerRequests] = useState<any[]>([]);
  const [serverCompanyUsers, setServerCompanyUsers] = useState<any[]>([]);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqCargo, setReqCargo] = useState('');
  const [reqMotivo, setReqMotivo] = useState('');
  const [reqSystems, setReqSystems] = useState<string[]>(['SST']);
  const [reqSidebar, setReqSidebar] = useState<string[]>(['trabajadores', 'riesgos', 'inspecciones', 'reportes']);
  const [reqSstTools, setReqSstTools] = useState<string[]>([]);
  const [submittingReq, setSubmittingReq] = useState(false);

  const loadMyUserRequests = async () => {
    try {
      const res = await fetch('/api/admin-master.php?accion=listar_mis_solicitudes_usuarios', {
        headers: authHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          setServerRequests(Array.isArray(data.solicitudes) ? data.solicitudes : []);
          setServerCompanyUsers(Array.isArray(data.usuariosEmpresa) ? data.usuariosEmpresa : []);
        }
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    if (user?.rol === 'cliente') {
      loadMyUserRequests();
    }
  }, [user?.usuario, user?.nit]);

  const handleSubmitUserRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqEmail.trim()) {
      showNotification('Ingresa nombre completo y correo electrónico del usuario.', 'warning');
      return;
    }
    setSubmittingReq(true);
    try {
      const res = await fetch('/api/admin-master.php?accion=solicitar_usuario_empresa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          nombre: reqName.trim(),
          email: reqEmail.trim(),
          cargo: reqCargo.trim() || 'Usuario Operativo',
          motivo: reqMotivo.trim(),
          permisosSolicitados: {
            mode: 'CUSTOM',
            systems: reqSystems,
            sidebar: reqSidebar,
            sstTools: reqSstTools.length > 0 ? reqSstTools : null
          }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showNotification(data.mensaje || 'Solicitud enviada al Super-Administrador AGAE.', 'success');
        setIsRequestModalOpen(false);
        setReqName('');
        setReqEmail('');
        setReqCargo('');
        setReqMotivo('');
        loadMyUserRequests();
      } else {
        showNotification(data.error || 'No se pudo enviar la solicitud.', 'warning');
      }
    } catch {
      showNotification('Error de conexión al enviar la solicitud.', 'warning');
    } finally {
      setSubmittingReq(false);
    }
  };

  // Cargar usuarios desde localStorage o inicializar con los datos de la empresa actual
  const buildDefaultCompanyUsers = () => {
    const cleanNit = (characterization.identification?.nit || organization.nit || '901000000').replace(/[^0-9]/g, '').slice(0, 9);
    const currentName = user?.nombre && user.nombre !== 'Usuario' ? user.nombre : (user?.nombre || 'Administrador Principal');
    const currentEmail = user?.usuario?.includes('@') 
      ? user.usuario 
      : (characterization.identification?.emailContacto || (user?.usuario ? `${user.usuario}@empresa.com` : 'administrador@empresa.com'));
    const currentUsername = user?.usuario || (cleanNit ? `admin.${cleanNit}` : 'admin');

    const defaultHseqLeader: SystemUser = {
      id: `usr-admin-${Date.now()}`,
      name: currentName,
      email: currentEmail,
      username: currentUsername,
      jobTitle: user?.cargo || 'Responsable del SG-SST',
      role: 'Responsable del SG-SST / Administrador Principal',
      permissionLevel: 'TOTAL',
      customPermissionsLabel: 'Total (Lectura / Escritura / Aprobación Técnica)',
      allowedModules: organization.activeModules?.length ? organization.activeModules : ['SST', 'ENVIRONMENTAL', 'PESV', 'ISO_9001', 'ISO_14001', 'ISO_45001'],
      status: 'ACTIVO',
      isPrimaryAdmin: true,
      temporaryPassword: `Agae${new Date().getFullYear()}*Admin`,
      createdAt: new Date().toISOString().substring(0, 10)
    };

    return [defaultHseqLeader];
  };

  const [users, setUsers] = useState<SystemUser[]>(() => {
    const cleanNit = (characterization.identification?.nit || organization.nit || '').replace(/[^0-9]/g, '').slice(0, 9);
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const matchesCurrentCompany = parsed.some((u: SystemUser) =>
              (cleanNit && u.username?.includes(cleanNit)) ||
              (user?.usuario && u.username?.toLowerCase() === (user.usuario || '').toLowerCase()) ||
              (user?.usuario && u.email?.toLowerCase() === (user.usuario || '').toLowerCase())
            );
            if (matchesCurrentCompany) {
              // Eliminar el usuario sintético de Gerente General que antes se autogeneraba
              const filtered = parsed.filter(
                (u: SystemUser) => !(u.id?.startsWith('usr-manager-') && u.username?.startsWith('gerencia.') && !u.isPrimaryAdmin)
              );
              if (filtered.length > 0) {
                const hasPrimary = filtered.some((u: SystemUser) => u.isPrimaryAdmin);
                if (!hasPrimary) {
                  filtered[0].isPrimaryAdmin = true;
                }
                return filtered;
              }
            }
          }
        }
      } catch (e) {
        console.warn('Error al cargar usuarios de localStorage:', e);
      }
    }

    return buildDefaultCompanyUsers();
  });

  // Guardar automáticamente cambios en localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.warn('Error al persistir usuarios:', e);
    }
  }, [users]);

  // Filtros de búsqueda
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('TODOS');
  const [filterStatus, setFilterStatus] = useState<'TODOS' | 'ACTIVO' | 'INACTIVO'>('TODOS');

  // Modal de Crear / Editar Usuario
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formJobTitle, setFormJobTitle] = useState('');
  const [formRolePreset, setFormRolePreset] = useState(ROLE_PRESETS[1].name);
  const [formCustomRole, setFormCustomRole] = useState('');
  const [formPermissionLevel, setFormPermissionLevel] = useState<UserPermissionLevel>('TOTAL');
  const [formCustomLabel, setFormCustomLabel] = useState('');
  const [formModules, setFormModules] = useState<ModuleType[]>(['SST']);
  const [formPassword, setFormPassword] = useState('');
  const [formStatus, setFormStatus] = useState<'ACTIVO' | 'INACTIVO'>('ACTIVO');
  const [formIsPrimaryAdmin, setFormIsPrimaryAdmin] = useState(false);
  const [showPasswordInModal, setShowPasswordInModal] = useState(false);

  // Modal de Credenciales / Compartir
  const [credentialsUser, setCredentialsUser] = useState<SystemUser | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSentSuccess, setEmailSentSuccess] = useState(false);

  // Modal para Cambiar Contraseña de Colaborador
  const [changePasswordTargetUser, setChangePasswordTargetUser] = useState<SystemUser | null>(null);

  // Generador de contraseñas seguras
  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let result = 'Agae' + new Date().getFullYear() + '*';
    for (let i = 0; i < 4; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Abrir modal para Crear Usuario
  const handleOpenCreateModal = () => {
    setEditingUserId(null);
    setFormName('');
    setFormEmail('');
    const randomUserNum = Math.floor(100 + Math.random() * 900);
    setFormUsername(`usuario.${randomUserNum}`);
    setFormJobTitle('');
    setFormRolePreset(ROLE_PRESETS[1].name); // Por defecto Líder HSEQ
    setFormCustomRole('');
    setFormPermissionLevel(ROLE_PRESETS[1].level);
    setFormCustomLabel(ROLE_PRESETS[1].label);
    setFormModules(organization.activeModules?.length ? organization.activeModules : ['SST']);
    setFormPassword(generateRandomPassword());
    setFormStatus('ACTIVO');
    setFormIsPrimaryAdmin(users.length === 0);
    setShowPasswordInModal(false);
    setIsModalOpen(true);
  };

  // Abrir modal para Editar Usuario
  const handleOpenEditModal = (targetUser: SystemUser) => {
    setEditingUserId(targetUser.id);
    setFormName(targetUser.name);
    setFormEmail(targetUser.email);
    setFormUsername(targetUser.username);
    setFormJobTitle(targetUser.jobTitle);
    
    const presetFound = ROLE_PRESETS.find(p => p.name === targetUser.role);
    if (presetFound) {
      setFormRolePreset(presetFound.name);
      setFormCustomRole('');
    } else {
      setFormRolePreset('Personalizado');
      setFormCustomRole(targetUser.role);
    }

    setFormPermissionLevel(targetUser.permissionLevel);
    setFormCustomLabel(targetUser.customPermissionsLabel || '');
    setFormModules(targetUser.allowedModules || ['SST']);
    setFormPassword(targetUser.temporaryPassword || generateRandomPassword());
    setFormStatus(targetUser.status);
    setFormIsPrimaryAdmin(!!targetUser.isPrimaryAdmin);
    setShowPasswordInModal(false);
    setIsModalOpen(true);
  };

  // Al cambiar el preset de rol, autocompletar sugerencias
  const handleRolePresetChange = (presetName: string) => {
    setFormRolePreset(presetName);
    const found = ROLE_PRESETS.find(p => p.name === presetName);
    if (found && presetName !== 'Personalizado') {
      if (!formJobTitle) setFormJobTitle(found.defaultJob);
      setFormPermissionLevel(found.level);
      setFormCustomLabel(found.label);
      if (found.modules.length > 0) {
        setFormModules(found.modules);
      }
      if (presetName.includes('Líder HSEQ')) {
        setFormIsPrimaryAdmin(true);
      }
    }
  };

  // Alternar módulo en el formulario
  const toggleFormModule = (mod: ModuleType) => {
    setFormModules(prev =>
      prev.includes(mod)
        ? (prev.length > 1 ? prev.filter(m => m !== mod) : prev)
        : [...prev, mod]
    );
  };

  // Guardar Usuario (Crear o Actualizar)
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim()) {
      showNotification('Por favor ingresa el nombre del usuario', 'warning');
      return;
    }
    if (!formUsername.trim()) {
      showNotification('Por favor asigna un nombre de usuario de acceso', 'warning');
      return;
    }

    const finalRole = formRolePreset === 'Personalizado' ? (formCustomRole.trim() || 'Rol Personalizado') : formRolePreset;
    const finalLabel = formCustomLabel.trim() || (
      formPermissionLevel === 'TOTAL' ? 'Total (Lectura / Escritura / Aprobación)' :
      formPermissionLevel === 'EDICION' ? 'Edición & Gestión' :
      formPermissionLevel === 'OPERATIVO' ? 'Inspecciones & Actas' :
      formPermissionLevel === 'AUDITORIA' ? 'Auditoría & Hallazgos' : 'Solo Lectura'
    );

    if (!editingUserId) {
      showNotification(
        'La creación directa de usuarios está deshabilitada. Usa "Solicitar Usuario Especial" para que el Administrador AGAE habilite los módulos y credenciales.',
        'warning'
      );
      return;
    }

    if (editingUserId) {
      // Actualizar existente (sin permitir elevar a acceso ilimitado TOTAL si no es Admin Principal)
      setUsers(prev => {
        const next = prev.map(u => {
          if (u.id === editingUserId) {
            const safePermissionLevel = u.isPrimaryAdmin
              ? formPermissionLevel
              : formPermissionLevel === 'TOTAL'
              ? (u.permissionLevel === 'TOTAL' ? 'EDICION' : u.permissionLevel)
              : formPermissionLevel;
            return {
              ...u,
              name: formName.trim(),
              email: formEmail.trim() || u.email,
              username: formUsername.trim().toLowerCase(),
              jobTitle: formJobTitle.trim() || 'Colaborador',
              role: finalRole,
              permissionLevel: safePermissionLevel,
              customPermissionsLabel: finalLabel,
              allowedModules: formModules,
              status: formStatus,
              isPrimaryAdmin: u.isPrimaryAdmin,
              temporaryPassword: formPassword.trim() || u.temporaryPassword
            };
          }
          return formIsPrimaryAdmin ? { ...u, isPrimaryAdmin: false } : u;
        });
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });

      // Sincronizar con cuenta de acceso si tiene clave
      if (formPassword.trim()) {
        saveProvisionedAccount({
          usuario: formUsername.trim().toLowerCase(),
          clave: formPassword.trim(),
          nombre: formName.trim(),
          empresa: organization.name,
          cargo: formJobTitle.trim() || finalRole,
          rol: 'cliente',
          nit: organization.nit
        });

        // Enviar por correo si se actualizó la contraseña
        if (formEmail.trim() && formEmail.includes('@')) {
          sendCredentialsByEmail({
            toEmail: formEmail.trim(),
            recipientName: formName.trim(),
            companyName: organization.name,
            username: formUsername.trim().toLowerCase(),
            temporaryPassword: formPassword.trim(),
            jobTitle: formJobTitle.trim() || finalRole,
            role: finalRole,
            modules: formModules
          }).then(res => {
            if (res.success) {
              showNotification(`Nuevas credenciales enviadas por correo a ${formEmail.trim()}`, 'success');
            }
          }).catch(e => console.warn('Nota sobre envío de credenciales:', e));
        }
      }

      showNotification(`Usuario "${formName}" actualizado exitosamente`, 'success');
    } else {
      // Crear nuevo
      const newUser: SystemUser = {
        id: `usr-${Date.now()}`,
        name: formName.trim(),
        email: formEmail.trim() || `${formUsername.trim().toLowerCase()}@agaesolutions.com`,
        username: formUsername.trim().toLowerCase(),
        jobTitle: formJobTitle.trim() || 'Colaborador',
        role: finalRole,
        permissionLevel: formPermissionLevel,
        customPermissionsLabel: finalLabel,
        allowedModules: formModules,
        status: formStatus,
        isPrimaryAdmin: formIsPrimaryAdmin,
        temporaryPassword: formPassword.trim() || generateRandomPassword(),
        createdAt: new Date().toISOString().substring(0, 10)
      };

      setUsers(prev => {
        const next = formIsPrimaryAdmin
          ? [...prev.map(u => ({ ...u, isPrimaryAdmin: false })), newUser]
          : [...prev, newUser];
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });

      // Guardar cuenta aprovisionada para permitir inicio de sesión
      saveProvisionedAccount({
        usuario: newUser.username,
        clave: newUser.temporaryPassword || 'Agae2026*',
        nombre: newUser.name,
        empresa: organization.name,
        cargo: newUser.jobTitle,
        rol: 'cliente',
        nit: organization.nit
      });

      // Enviar automáticamente credenciales por correo electrónico
      if (newUser.email && newUser.email.includes('@')) {
        sendCredentialsByEmail({
          toEmail: newUser.email,
          recipientName: newUser.name,
          companyName: organization.name,
          username: newUser.username,
          temporaryPassword: newUser.temporaryPassword || 'Agae2026*',
          jobTitle: newUser.jobTitle,
          role: newUser.role,
          modules: newUser.allowedModules
        }).then(res => {
          if (res.success) {
            showNotification(`Credenciales de acceso enviadas al correo: ${newUser.email}`, 'success');
          }
        }).catch(e => console.warn('Nota sobre envío de credenciales:', e));
      }

      showNotification(`Nuevo usuario "${formName}" creado y habilitado en la plataforma`, 'success');
    }

    // Sincronizar Responsable SG-SST si es Líder HSEQ o Admin Principal
    const isLeader = formIsPrimaryAdmin || finalRole.includes('Líder HSEQ') || formJobTitle.toLowerCase().includes('hseq');
    if (isLeader) {
      updateSstResponsible({
        fullName: formName.trim(),
        profession: formJobTitle.trim() || 'Líder HSEQ / Profesional SST'
      });
      try {
        localStorage.setItem('agae_sst_responsible_name', formName.trim());
        localStorage.setItem('agae_sst_responsible_job', formJobTitle.trim());
      } catch {}
    }

    // Sincronizar en caliente la sesión actual si coincide o es el admin principal
    if (user?.usuario?.toLowerCase() === formUsername.trim().toLowerCase() || formIsPrimaryAdmin || editingUserId) {
      updateUser({
        nombre: formName.trim(),
        cargo: formJobTitle.trim()
      });
    }

    // Disparar eventos globales para actualizar Navbar en tiempo real
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('agae-system-users-updated'));
      window.dispatchEvent(new CustomEvent('agae-sst-responsible-updated'));
    }

    setIsModalOpen(false);
  };

  // Designar directamente a un usuario como Administrador Principal (1 clic)
  const handleSetAsPrimaryAdmin = (targetUser: SystemUser) => {
    setUsers(prev => {
      const next = prev.map(u => ({
        ...u,
        isPrimaryAdmin: u.id === targetUser.id
      }));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    // Sincronizar Responsable SG-SST
    updateSstResponsible({
      fullName: targetUser.name,
      profession: targetUser.jobTitle || 'Líder HSEQ'
    });
    try {
      localStorage.setItem('agae_sst_responsible_name', targetUser.name);
      localStorage.setItem('agae_sst_responsible_job', targetUser.jobTitle);
    } catch {}

    // Actualizar usuario de sesión si aplica
    updateUser({
      nombre: targetUser.name,
      cargo: targetUser.jobTitle
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('agae-system-users-updated'));
      window.dispatchEvent(new CustomEvent('agae-sst-responsible-updated'));
    }

    showNotification(`"${targetUser.name}" ha sido designado como Administrador Principal (Líder HSEQ)`, 'success');
  };

  // Alternar Estado Activo / Inactivo
  const handleToggleStatus = (targetUser: SystemUser) => {
    if (targetUser.isPrimaryAdmin) {
      showNotification('El Administrador Principal no puede ser desactivado para garantizar acceso a la cuenta.', 'warning');
      return;
    }

    const nextStatus = targetUser.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    setUsers(prev => prev.map(u => u.id === targetUser.id ? { ...u, status: nextStatus } : u));
    showNotification(`Estado de "${targetUser.name}" actualizado a ${nextStatus}`, 'info');
  };

  // Eliminar Usuario
  const handleDeleteUser = (targetUser: SystemUser) => {
    if (targetUser.isPrimaryAdmin) {
      showNotification('El Administrador Principal no puede ser eliminado.', 'warning');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el acceso del usuario "${targetUser.name}"? Esta acción revocará sus permisos.`)) {
      setUsers(prev => prev.filter(u => u.id !== targetUser.id));
      deleteProvisionedAccount(targetUser.username);
      showNotification(`Usuario "${targetUser.name}" eliminado del control de accesos`, 'info');
    }
  };

  // Copiar credenciales al portapapeles
  const handleCopyCredentials = (targetUser: SystemUser) => {
    const text = `*ACCESO A LA PLATAFORMA AGAE INTEGRAL 360+*\n` +
      `Organización: ${organization.name}\n` +
      `Nombre: ${targetUser.name}\n` +
      `Cargo / Rol: ${targetUser.jobTitle} (${targetUser.role})\n` +
      `URL de Acceso: https://agaesolutions.com/?vista=app\n` +
      `Usuario: ${targetUser.username}\n` +
      `Clave Temporal: ${targetUser.temporaryPassword || 'Agae2026*'}\n` +
      `Módulos Asignados: ${targetUser.allowedModules.join(', ')}\n\n` +
      `_Por seguridad, cambia tu contraseña al ingresar por primera vez._`;

    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    showNotification('Credenciales de acceso copiadas al portapapeles para remitir al colaborador', 'success');
    setTimeout(() => setCopiedKey(false), 2500);
  };

  // Enviar credenciales por correo electrónico bajo demanda
  const handleSendEmailCredentials = async (targetUser: SystemUser) => {
    if (!targetUser.email || !targetUser.email.includes('@')) {
      showNotification(`El usuario "${targetUser.name}" no tiene un correo electrónico válido configurado`, 'warning');
      return;
    }

    setIsSendingEmail(true);
    setEmailSentSuccess(false);
    try {
      const res = await sendCredentialsByEmail({
        toEmail: targetUser.email,
        recipientName: targetUser.name,
        companyName: organization.name,
        username: targetUser.username,
        temporaryPassword: targetUser.temporaryPassword || 'Agae2026*',
        jobTitle: targetUser.jobTitle,
        role: targetUser.role,
        modules: targetUser.allowedModules
      });

      if (res.success) {
        setEmailSentSuccess(true);
        showNotification(res.message || `Credenciales enviadas exitosamente a ${targetUser.email}`, 'success');
        setTimeout(() => setEmailSentSuccess(false), 3500);
      } else {
        showNotification(res.message || 'No fue posible remitir el correo en este momento', 'warning');
      }
    } catch (e) {
      console.warn('Error al enviar correo de credenciales:', e);
      showNotification('Error de conexión al enviar el correo. Puedes copiar las credenciales manualmente.', 'warning');
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Cargar Roles Sugeridos de Ejemplo para la Empresa
  const handleLoadSuggestedRoles = () => {
    const defaultTemplates: Array<Omit<SystemUser, 'id' | 'createdAt'>> = [
      {
        name: 'Ing. Marcela Rincón',
        email: 'calidad@' + ((organization.name || '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'empresa') + '.com',
        username: 'marcela.rincon',
        jobTitle: 'Auditora Interna / Calidad HSEQ',
        role: 'Auditor Interno / Calidad',
        permissionLevel: 'AUDITORIA',
        customPermissionsLabel: 'Auditoría & Hallazgos',
        allowedModules: ['SST', 'ISO_9001', 'ISO_14001', 'ISO_45001'],
        status: 'ACTIVO',
        temporaryPassword: 'Agae' + new Date().getFullYear() + '*Audit'
      },
      {
        name: 'Carlos Ramírez',
        email: 'copasst@' + ((organization.name || '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'empresa') + '.com',
        username: 'carlos.ramirez',
        jobTitle: 'Presidente COPASST',
        role: 'Presidente / Secretario COPASST',
        permissionLevel: 'OPERATIVO',
        customPermissionsLabel: 'Inspecciones & Actas COPASST',
        allowedModules: ['SST'],
        status: 'ACTIVO',
        temporaryPassword: 'Agae' + new Date().getFullYear() + '*Copasst'
      },
      {
        name: 'Laura Gómez',
        email: 'brigadas@' + ((organization.name || '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'empresa') + '.com',
        username: 'laura.gomez',
        jobTitle: 'Coordinadora de Brigada de Emergencia',
        role: 'Coordinador de Brigada / Emergencias',
        permissionLevel: 'OPERATIVO',
        customPermissionsLabel: 'Inspección de Emergencias',
        allowedModules: ['SST'],
        status: 'ACTIVO',
        temporaryPassword: 'Agae' + new Date().getFullYear() + '*Brigada'
      }
    ];

    const newUsers = defaultTemplates.map((t, idx) => ({
      ...t,
      id: `usr-sugg-${Date.now()}-${idx}`,
      createdAt: new Date().toISOString().substring(0, 10)
    }));

    setUsers(prev => [...prev, ...newUsers]);
    newUsers.forEach(u => {
      saveProvisionedAccount({
        usuario: u.username,
        clave: u.temporaryPassword || 'Agae2026*',
        nombre: u.name,
        empresa: organization.name,
        cargo: u.jobTitle,
        rol: 'cliente',
        nit: organization.nit
      });
    });

    showNotification('3 perfiles de equipo (Auditoría, COPASST y Brigadas) incorporados para personalización manual', 'success');
  };

  // Filtrado de usuarios
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch = searchQuery === '' ||
        (u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.username || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.jobTitle || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.role || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchesRole = filterRole === 'TODOS' || u.role === filterRole;
      const matchesStatus = filterStatus === 'TODOS' || u.status === filterStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, filterRole, filterStatus]);

  // Lista única de roles para el filtro
  const availableRolesForFilter = useMemo(() => {
    const list = Array.from(new Set(users.map(u => u.role)));
    return list;
  }, [users]);

  // Contadores
  const activeCount = users.filter(u => u.status === 'ACTIVO').length;
  const adminCount = users.filter(u => u.permissionLevel === 'TOTAL').length;

  return (
    <div className="space-y-5 text-xs">
      {/* Header con Resumen & Botón de Nuevo Usuario */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-slate-900">
                Control de Accesos & Perfiles de Usuario
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                Personalización Manual Habilitada
              </span>
            </div>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Administra los usuarios con acceso al entorno de <strong>{organization.name}</strong>, define cargos, credenciales y niveles de autorización por módulo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setReqSystems(organization.activeModules?.length ? organization.activeModules : ['SST']);
                setReqSstTools(
                  Array.isArray(organization.allowedSstTools)
                    ? organization.allowedSstTools
                    : allSstToolIds.slice(0, 4)
                );
                setIsRequestModalOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
              title="Solicitar al Super-Administrador AGAE la creación de un usuario con acceso a módulos específicos y envío de credenciales"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Solicitar Usuario Especial</span>
            </button>
          </div>
        </div>

        {(serverRequests.length > 0 || serverCompanyUsers.length > 1) && (
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-indigo-950 uppercase">
                Solicitudes de Usuarios Especiales al Administrador AGAE ({serverRequests.length})
              </span>
              <button
                type="button"
                onClick={loadMyUserRequests}
                className="text-[10px] font-bold text-indigo-700 hover:underline cursor-pointer"
              >
                Actualizar estado
              </button>
            </div>
            {serverRequests.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {serverRequests.map(sol => (
                  <div
                    key={sol.id}
                    className="p-2.5 rounded-lg bg-white border border-indigo-100 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{sol.nombre}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {sol.email} • {sol.cargo}
                      </div>
                      {sol.usuarioCreado && (
                        <div className="text-[10px] font-mono text-emerald-700">
                          Usuario: {sol.usuarioCreado}
                        </div>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        sol.estado === 'APROBADA'
                          ? 'bg-emerald-100 text-emerald-800'
                          : sol.estado === 'RECHAZADA'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {sol.estado}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Métricas Rápidas */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Total Usuarios</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-black text-slate-900">{users.length}</span>
              <span className="text-[10px] text-indigo-700 font-semibold">Gestionados por AGAE</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
            <span className="text-[10px] font-bold text-emerald-800 block uppercase tracking-wider">Usuarios Activos</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-black text-emerald-950">{activeCount}</span>
              <span className="text-[10px] text-emerald-700">con acceso habilitado</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200">
            <span className="text-[10px] font-bold text-blue-800 block uppercase tracking-wider">Acceso Total / Admin</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-black text-blue-950">{adminCount}</span>
              <span className="text-[10px] text-blue-700">Dirección y HSEQ</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-purple-50/70 border border-purple-200">
            <span className="text-[10px] font-bold text-purple-800 block uppercase tracking-wider">Seguridad Cloud</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xs font-black text-purple-950">PBKDF2 SHA-256</span>
              <span className="text-[9px] text-purple-700">Cifrado Seguro</span>
            </div>
          </div>
        </div>

        {/* Barra de Búsqueda y Filtros */}
        <div className="pt-2 flex flex-col sm:flex-row gap-2 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nombre, correo, usuario o cargo..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
              <span className="text-[10px] text-slate-500 px-2 font-bold">Estado:</span>
              {(['TODOS', 'ACTIVO', 'INACTIVO'] as const).map(st => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-all cursor-pointer ${
                    filterStatus === st
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'TODOS' ? 'Todos' : st === 'ACTIVO' ? 'Activos' : 'Inactivos'}
                </button>
              ))}
            </div>

            {availableRolesForFilter.length > 1 && (
              <select
                value={filterRole}
                onChange={e => setFilterRole(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="TODOS">Todos los Roles ({availableRolesForFilter.length})</option>
                {availableRolesForFilter.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Tabla de Usuarios y Permisos */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Usuario & Credenciales</th>
                <th className="py-3 px-4">Cargo en la Organización</th>
                <th className="py-3 px-4">Rol en el Sistema</th>
                <th className="py-3 px-4">Nivel de Permisos</th>
                <th className="py-3 px-4">Módulos Asignados</th>
                <th className="py-3 px-3 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Acciones Manuales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-xs">No se encontraron usuarios con los filtros aplicados</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Puedes crear uno nuevo con el botón "+ Nuevo Usuario / Asignar Perfil"</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => {
                  const isCurrentSession = user?.usuario && (u.username || '').toLowerCase() === (user.usuario || '').toLowerCase();
                  const initials = u.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || 'U';

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Usuario & Contacto */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-black shrink-0 shadow-2xs ${
                            u.isPrimaryAdmin
                              ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
                              : u.permissionLevel === 'TOTAL'
                              ? 'bg-gradient-to-br from-blue-600 to-indigo-700'
                              : 'bg-gradient-to-br from-slate-600 to-slate-800'
                          }`}>
                            {initials}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900 text-xs">{u.name}</span>
                              {u.isPrimaryAdmin && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                                  <ShieldCheck className="w-2.5 h-2.5 text-emerald-700" />
                                  Admin Principal (Líder HSEQ)
                                </span>
                              )}
                              {u.role?.includes('Gerente General') && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-100 text-blue-900 border border-blue-300">
                                  Aprobación Documental
                                </span>
                              )}
                              {isCurrentSession && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                                  Tú
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                              <span className="font-mono bg-slate-100 px-1 py-0.2 rounded text-slate-600">@{u.username}</span>
                              <span>•</span>
                              <span>{u.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Cargo Laboral */}
                      <td className="py-3 px-4 font-medium text-slate-800">
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{u.jobTitle}</span>
                        </div>
                      </td>

                      {/* Rol */}
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {u.role}
                      </td>

                      {/* Nivel de Permisos */}
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                          u.permissionLevel === 'TOTAL'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : u.permissionLevel === 'EDICION'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : u.permissionLevel === 'AUDITORIA'
                            ? 'bg-purple-100 text-purple-800 border border-purple-200'
                            : u.permissionLevel === 'OPERATIVO'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          <ShieldCheck className="w-3 h-3" />
                          <span>{u.customPermissionsLabel || u.permissionLevel}</span>
                        </span>
                      </td>

                      {/* Módulos Asignados */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1 flex-wrap max-w-xs">
                          {u.allowedModules && u.allowedModules.length > 0 ? (
                            u.allowedModules.map(m => (
                              <span
                                key={m}
                                className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-700 border border-slate-200"
                              >
                                {m === 'SST' ? 'SG-SST' : m === 'ENVIRONMENTAL' ? 'Ambiental' : m === 'PESV' ? 'PESV' : m.replace('_', ' ')}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Sin módulos</span>
                          )}
                        </div>
                      </td>

                      {/* Estado */}
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => handleToggleStatus(u)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-transform hover:scale-105 ${
                            u.status === 'ACTIVO'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                              : 'bg-slate-100 text-slate-500 border border-slate-300'
                          }`}
                          title="Haz clic para alternar entre Activo e Inactivo"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'ACTIVO' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          <span>{u.status === 'ACTIVO' ? 'Activo' : 'Inactivo'}</span>
                        </button>
                      </td>

                      {/* Acciones */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setCredentialsUser(u);
                            }}
                            className="p-1.5 rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Ver / Copiar Credenciales de Acceso"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleSendEmailCredentials(u)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition-colors cursor-pointer"
                            title="Enviar credenciales de acceso por correo electrónico"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setChangePasswordTargetUser(u)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Cambiar o restablecer contraseña de este usuario"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenEditModal(u)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition-colors cursor-pointer"
                            title="Editar usuario y permisos"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {!u.isPrimaryAdmin && (
                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Eliminar usuario"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Crear / Editar Usuario & Perfil */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
            {/* Header del Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    {editingUserId ? 'Editar Control de Acceso & Perfil' : 'Nuevo Usuario & Asignación de Perfil'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Define la identidad, rol, alcance y nivel de autorización en la plataforma
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSaveUser} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Sección 1: Datos Personales y de Acceso */}
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider block border-b pb-1">
                  1. Identificación & Credenciales de Acceso
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Nombre Completo *</label>
                    <input
                      type="text"
                      placeholder="Ej. Juan Carlos Silva"
                      value={formName}
                      onChange={e => setFormName(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Correo Electrónico *</label>
                    <input
                      type="email"
                      placeholder="ejemplo@empresa.com"
                      value={formEmail}
                      onChange={e => setFormEmail(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Usuario de Ingreso * <span className="font-normal text-slate-500">(Login)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. juan.silva o admin.9016952401"
                      value={formUsername}
                      onChange={e => setFormUsername(e.target.value.toLowerCase().trim())}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Cargo en la Organización *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Gerente General, Especialista SST..."
                      value={formJobTitle}
                      onChange={e => setFormJobTitle(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Contraseña Temporal */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Contraseña de Acceso al Portal</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormPassword(generateRandomPassword())}
                      className="text-[10px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Generar Clave Aleatoria</span>
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPasswordInModal ? 'text' : 'password'}
                      value={formPassword}
                      onChange={e => setFormPassword(e.target.value)}
                      className="w-full pl-3 pr-10 py-1.5 rounded-lg bg-white border border-slate-300 font-mono text-xs text-slate-900 outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordInModal(!showPasswordInModal)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPasswordInModal ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Designación de Administrador Principal (Líder HSEQ) */}
                <div className={`p-3 rounded-xl border transition-all ${
                  formIsPrimaryAdmin
                    ? 'bg-emerald-50/90 border-emerald-400 shadow-2xs'
                    : 'bg-slate-50 border-slate-200'
                }`}>
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsPrimaryAdmin}
                      onChange={e => setFormIsPrimaryAdmin(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Designar como Administrador Principal de la Plataforma (Líder HSEQ)</span>
                      </span>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                        El Administrador Principal es quien gestiona técnica y operativamente toda la plataforma. El Gerente General mantiene su perfil de Aprobación Documental y Dirección General.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Sección 2: Perfil y Rol */}
              <div className="space-y-3 pt-2">
                <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider block border-b pb-1">
                  2. Perfil de Usuario & Nivel de Autorización
                </span>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Seleccionar Perfil / Rol Prediseñado o Personalizado:
                  </label>
                  <select
                    value={formRolePreset}
                    onChange={e => handleRolePresetChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 outline-none focus:border-emerald-500 cursor-pointer font-medium"
                  >
                    {ROLE_PRESETS.map(p => (
                      <option key={p.name} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {formRolePreset === 'Personalizado' && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Nombre del Rol Personalizado:
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Inspector Ambiental de Planta"
                      value={formCustomRole}
                      onChange={e => setFormCustomRole(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                {/* Niveles de Permiso Radio Cards */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
                    Nivel de Autorización en la Plataforma:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      {
                        level: 'TOTAL' as UserPermissionLevel,
                        title: 'Total (Aprobación & Configuración)',
                        desc: 'Lectura, creación, edición, aprobación gerencial y firmas legales.'
                      },
                      {
                        level: 'EDICION' as UserPermissionLevel,
                        title: 'Edición & Gestión Operativa',
                        desc: 'Carga de evidencias, ejecución de actividades y registro de planes.'
                      },
                      {
                        level: 'OPERATIVO' as UserPermissionLevel,
                        title: 'Operativo (Inspecciones & Actas)',
                        desc: 'Diligenciamiento de listas de chequeo en campo, actas y reportes QR.'
                      },
                      {
                        level: 'AUDITORIA' as UserPermissionLevel,
                        title: 'Auditoría & Hallazgos',
                        desc: 'Evaluación de estándares, no conformidades y acciones ACPM.'
                      },
                      {
                        level: 'LECTURA' as UserPermissionLevel,
                        title: 'Solo Consulta / Lectura',
                        desc: 'Visualización de tableros, indicadores, políticas y repositorio.'
                      }
                    ].map(item => (
                      <label
                        key={item.level}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                          formPermissionLevel === item.level
                            ? 'bg-emerald-50/70 border-emerald-500 shadow-2xs font-bold text-emerald-950'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="permissionLevel"
                          checked={formPermissionLevel === item.level}
                          onChange={() => setFormPermissionLevel(item.level)}
                          className="mt-0.5 text-emerald-600"
                        />
                        <div>
                          <span className="text-[11px] block">{item.title}</span>
                          <span className="text-[10px] text-slate-500 font-normal leading-tight block mt-0.5">
                            {item.desc}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sección 3: Módulos con Acceso */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b pb-1">
                  <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                    3. Módulos con Acceso Autorizado
                  </span>
                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setFormModules(['SST', 'ENVIRONMENTAL', 'PESV', 'ISO_9001', 'ISO_14001', 'ISO_45001'])}
                      className="text-emerald-700 font-bold hover:underline cursor-pointer"
                    >
                      Todos
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => setFormModules(['SST'])}
                      className="text-slate-500 hover:underline cursor-pointer"
                    >
                      Solo SG-SST
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'SST' as ModuleType, label: 'SG-SST (Seguridad)', icon: HardHat },
                    { id: 'ENVIRONMENTAL' as ModuleType, label: 'Gestión Ambiental', icon: Leaf },
                    { id: 'PESV' as ModuleType, label: 'Seguridad Vial (PESV)', icon: Car },
                    { id: 'ISO_9001' as ModuleType, label: 'Normas ISO', icon: Award },
                    { id: 'TRANSVERSAL' as ModuleType, label: 'Inspecciones & QR', icon: ShieldCheck }
                  ].map(mod => {
                    const isChecked = formModules.includes(mod.id);
                    const Icon = mod.icon;
                    return (
                      <label
                        key={mod.id}
                        className={`p-2 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-950'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleFormModule(mod.id)}
                          className="rounded text-emerald-600 cursor-pointer"
                        />
                        <Icon className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        <span className="text-[11px]">{mod.label}</span>
                      </label>
                    );
                  })}
                </div>

                {/* Estado Activo / Inactivo */}
                <div className="pt-2 flex items-center justify-between">
                  <span className="font-bold text-slate-700">Estado de la Cuenta:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormStatus('ACTIVO')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        formStatus === 'ACTIVO'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Activo
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormStatus('INACTIVO')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        formStatus === 'INACTIVO'
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Inactivo / Bloqueado
                    </button>
                  </div>
                </div>
              </div>

              {/* Botones de Acción */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer"
                >
                  {editingUserId ? 'Guardar Cambios' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Ver / Compartir Credenciales */}
      {credentialsUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Credenciales de Acceso</h3>
                  <p className="text-[11px] text-slate-500">{credentialsUser.name}</p>
                </div>
              </div>
              <button
                onClick={() => setCredentialsUser(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Plataforma Cloud:</span>
                <span className="font-semibold text-slate-900">AGAE SOLUTIONS S.A.S.</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Usuario de Acceso:</span>
                <span className="font-mono font-bold text-emerald-950 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block">
                  {credentialsUser.username}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Contraseña Temporal:</span>
                <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300 inline-block">
                  {credentialsUser.temporaryPassword || 'Agae2026*'}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Enlace de Ingreso:</span>
                <a
                  href="https://agaesolutions.com/?vista=app"
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-700 underline font-medium block truncate"
                >
                  https://agaesolutions.com/?vista=app
                </a>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleSendEmailCredentials(credentialsUser)}
                disabled={isSendingEmail}
                className="w-full py-2.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                {isSendingEmail ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : emailSentSuccess ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                ) : (
                  <Mail className="w-4 h-4" />
                )}
                <span>
                  {isSendingEmail
                    ? 'Enviando credenciales por correo...'
                    : emailSentSuccess
                    ? `¡Correo enviado a ${credentialsUser.email}!`
                    : `Enviar Credenciales al Correo (${credentialsUser.email})`}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCredentials(credentialsUser)}
                  className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  {copiedKey ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey ? '¡Copiado!' : 'Copiar al Portapapeles'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCredentialsUser(null)}
                  className="py-2 px-4 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Solicitar Usuario Especial al Super-Administrador */}
      {isRequestModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitUserRequest}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Solicitar Usuario con Permisos Especiales
                </h3>
                <p className="text-[11px] text-slate-500">
                  El Super-Administrador AGAE creará este acceso con los módulos exactos que autorices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRequestModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre completo *</label>
                <input
                  type="text"
                  required
                  value={reqName}
                  onChange={e => setReqName(e.target.value)}
                  placeholder="Ej. Laura Gómez"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Correo electrónico *</label>
                <input
                  type="email"
                  required
                  value={reqEmail}
                  onChange={e => setReqEmail(e.target.value)}
                  placeholder="laura@empresa.com"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Cargo / Rol</label>
                <input
                  type="text"
                  value={reqCargo}
                  onChange={e => setReqCargo(e.target.value)}
                  placeholder="Ej. Coordinador COPASST / Inspector"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Observación / Alcance</label>
                <input
                  type="text"
                  value={reqMotivo}
                  onChange={e => setReqMotivo(e.target.value)}
                  placeholder="Ej. Solo inspecciones y COPASST"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="text-[11px] font-bold text-slate-800">Módulos del menú lateral solicitados:</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {allSidebarIds.map(m => {
                  const active = reqSidebar.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setReqSidebar(prev => (prev.includes(m.id) ? prev.filter(x => x !== m.id) : [...prev, m.id]))
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border text-left cursor-pointer ${
                        active
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-900'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {active ? '✓ ' : ''}{m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-800">
                  Submódulos SG-SST por Pestaña ({reqSstTools.length}/{allSstToolIds.length}):
                </span>
                <div className="flex gap-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setReqSstTools(allSstToolIds)}
                    className="font-bold text-indigo-700 cursor-pointer"
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setReqSstTools([])}
                    className="font-bold text-rose-600 cursor-pointer"
                  >
                    Limpiar
                  </button>
                </div>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {SST_PROCESSES_CATALOG.map(proc => (
                  <div key={proc.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-[10px] font-black text-slate-800">{proc.title}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {proc.tools.map(tool => {
                        const active = reqSstTools.includes(tool.id);
                        const cleanName = tool.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() =>
                              setReqSstTools(prev =>
                                prev.includes(tool.id) ? prev.filter(x => x !== tool.id) : [...prev, tool.id]
                              )
                            }
                            className={`px-2 py-1 rounded text-[10px] font-bold border text-left cursor-pointer ${
                              active
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                : 'bg-white border-slate-200 text-slate-500'
                            }`}
                          >
                            {active ? '✓ ' : ''}{cleanName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsRequestModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submittingReq}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submittingReq ? 'Enviando...' : 'Enviar Solicitud al Admin AGAE'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal para Cambiar Contraseña de Colaborador */}
      {changePasswordTargetUser && (
        <ChangePasswordModal
          isOpen={!!changePasswordTargetUser}
          onClose={() => setChangePasswordTargetUser(null)}
          user={{
            username: changePasswordTargetUser.username,
            name: changePasswordTargetUser.name,
            email: changePasswordTargetUser.email
          }}
          onSuccess={(newPass: string) => {
            setUsers(prev => {
              const next = prev.map(u => u.id === changePasswordTargetUser.id ? { ...u, temporaryPassword: newPass } : u);
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
              } catch {}
              return next;
            });
            showNotification(`Contraseña de "${changePasswordTargetUser.name}" actualizada con éxito`, 'success');
          }}
        />
      )}
    </div>
  );
};
