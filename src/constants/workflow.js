export const DAILY_CAPACITY_MINUTES = 480; // 8 horas de trabalho por dia

export const TASK_STATUS_ORDER = [
  'aguardando',
  'em_execucao',
  'pronto',
  'retirado',
  'recusado',
];

export const STATUS_CONFIG = {
  aguardando: {
    key: 'aguardando',
    label: 'Aguardando',
    shortLabel: 'Aguardando',
    cardBorder: 'border-red-500',
    cardBg: 'bg-red-50/70 hover:bg-red-50',
    accentBar: 'bg-red-500',
    badgeBg: 'bg-red-100 text-red-800 border-red-200',
    dot: 'bg-red-500',
    buttonActive: 'bg-red-600 text-white border-red-600 shadow-sm',
    buttonIdle: 'bg-white text-red-700 border-red-200 hover:bg-red-50',
  },
  em_execucao: {
    key: 'em_execucao',
    label: 'Em execução',
    shortLabel: 'Executando',
    cardBorder: 'border-amber-400',
    cardBg: 'bg-amber-50/80 hover:bg-amber-50',
    accentBar: 'bg-amber-400',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
    dot: 'bg-amber-400',
    buttonActive: 'bg-amber-500 text-white border-amber-500 shadow-sm',
    buttonIdle: 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50',
  },
  pronto: {
    key: 'pronto',
    label: 'Pronto',
    shortLabel: 'Pronto',
    cardBorder: 'border-emerald-500',
    cardBg: 'bg-emerald-50/75 hover:bg-emerald-50',
    accentBar: 'bg-emerald-500',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    buttonActive: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    buttonIdle: 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50',
  },
  retirado: {
    key: 'retirado',
    label: 'Retirado',
    shortLabel: 'Retirado',
    cardBorder: 'border-blue-500',
    cardBg: 'bg-blue-50/70 hover:bg-blue-50',
    accentBar: 'bg-blue-500',
    badgeBg: 'bg-blue-100 text-blue-800 border-blue-200',
    dot: 'bg-blue-500',
    buttonActive: 'bg-blue-600 text-white border-blue-600 shadow-sm',
    buttonIdle: 'bg-white text-blue-700 border-blue-200 hover:bg-blue-50',
  },
  recusado: {
    key: 'recusado',
    label: 'Recusado',
    shortLabel: 'Recusado',
    cardBorder: 'border-purple-600',
    cardBg: 'bg-purple-50/80 hover:bg-purple-50',
    accentBar: 'bg-purple-600',
    badgeBg: 'bg-purple-100 text-purple-900 border-purple-300',
    dot: 'bg-purple-600',
    buttonActive: 'bg-purple-700 text-white border-purple-700 shadow-sm',
    buttonIdle: 'bg-white text-purple-800 border-purple-200 hover:bg-purple-50',
  },
};

export const REJECTION_SUGGESTIONS = [
  'Peça suja',
  'Sem condições de trabalhar',
  'Tecido danificado / rasgado',
  'Falta de marcação / medida',
];

export const PRIORITY_ORDER = ['normal', 'urgente', 'passar_na_frente'];

export const PRIORITY_CONFIG = {
  normal: {
    key: 'normal',
    label: 'Normal',
    description: 'Entra no final da fila padrão',
    requiresApproval: false,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    buttonActive: 'bg-slate-900 text-white border-slate-900',
    buttonIdle: 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50',
  },
  urgente: {
    key: 'urgente',
    label: 'Urgente',
    description: 'Avaliado pelo alfaiate ou gerente',
    requiresApproval: true,
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    buttonActive: 'bg-amber-500 text-white border-amber-500',
    buttonIdle: 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50',
  },
  passar_na_frente: {
    key: 'passar_na_frente',
    label: 'Passar na frente',
    description: 'Requer autorização para furar a fila',
    requiresApproval: true,
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    buttonActive: 'bg-rose-600 text-white border-rose-600',
    buttonIdle: 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50',
  },
};

export const ACTIVITY_TYPES = {
  criado: { label: 'Entrada', badge: 'bg-emerald-100 text-emerald-800' },
  fila: { label: 'Fila', badge: 'bg-indigo-100 text-indigo-800' },
  status: { label: 'Status', badge: 'bg-blue-100 text-blue-800' },
  recusado: { label: 'Recusado', badge: 'bg-purple-100 text-purple-900' },
  comentario: { label: 'Comentário', badge: 'bg-amber-100 text-amber-900' },
  editado: { label: 'Editado', badge: 'bg-sky-100 text-sky-800' },
  excluido: { label: 'Excluído', badge: 'bg-red-100 text-red-800' },
  prioridade: { label: 'Prioridade', badge: 'bg-rose-100 text-rose-800' },
};

export const USER_ROLES = [
  { key: 'vendedor', label: 'Vendedor' },
  { key: 'alfaiate', label: 'Alfaiate / Costureira' },
  { key: 'gerente', label: 'Gerente' },
];

export function getRoleLabel(roleKey) {
  return USER_ROLES.find((r) => r.key === roleKey)?.label || 'Vendedor';
}

export function canReviewPriority(roleKey) {
  return roleKey === 'alfaiate' || roleKey === 'gerente';
}
