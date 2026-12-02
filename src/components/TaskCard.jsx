import { Clock, AlertTriangle } from 'lucide-react';
import { PRIORITY_CONFIG, STATUS_CONFIG } from '../constants/workflow';
import { formatDuration } from '../utils/queueScheduler';

function getTaskTitle(task) {
  if (Array.isArray(task.procedures) && task.procedures.length > 0) {
    const first = task.procedures[0].name;
    const extra = task.procedures.length - 1;
    return extra > 0 ? `${first} +${extra}` : first;
  }
  return task.procedureName || 'Ajuste';
}

export default function TaskCard({ task, onSelect }) {
  const status = STATUS_CONFIG[task.status] || STATUS_CONFIG.aguardando;
  const priority = task.priority || 'normal';
  const priorityCfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.normal;
  const approvalStatus = task.priorityApproval?.status;
  const showPriorityTag = priority !== 'normal' && approvalStatus !== 'recusado';

  return (
    <button
      type="button"
      onClick={() => onSelect(task)}
      className={`group relative flex w-full flex-col justify-between rounded-xl border-2 p-3 text-left transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${status.cardBorder} ${status.cardBg}`}
    >
      {/* Topo: Número da ordem + Procedimento(s) */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="shrink-0 font-mono text-xs font-bold tracking-tight text-slate-500">
              {task.code}
            </span>
            <h3 className="truncate text-sm font-semibold leading-snug text-slate-900">
              {getTaskTitle(task)}
            </h3>
          </div>
          {task.garmentTypeName && (
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
              {task.garmentTypeName}
            </p>
          )}
        </div>
        <span
          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${status.dot}`}
          title={status.label}
        />
      </div>

      {/* Selo de prioridade quando aplicável */}
      {showPriorityTag && (
        <div className="mt-1.5 flex items-center gap-1">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${priorityCfg.badgeClass}`}
          >
            <AlertTriangle className="h-2.5 w-2.5" />
            {priorityCfg.label}
            {approvalStatus === 'pendente' ? ' · Pendente' : ''}
          </span>
        </div>
      )}

      {/* Base: Solicitante + Tempo total */}
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-medium text-slate-700">
          req <span className="font-semibold text-slate-900">{task.requester}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/80 px-1.5 py-0.5 font-medium text-slate-600 ring-1 ring-slate-200/80">
          <Clock className="h-3 w-3 text-slate-400" />
          {formatDuration(task.durationMinutes)}
        </span>
      </div>
    </button>
  );
}
