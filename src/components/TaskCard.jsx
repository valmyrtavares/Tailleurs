import { Clock } from 'lucide-react';
import { STATUS_CONFIG } from '../constants/workflow';
import { formatDuration } from '../utils/queueScheduler';

export default function TaskCard({ task, onSelect }) {
  const status = STATUS_CONFIG[task.status] || STATUS_CONFIG.aguardando;

  return (
    <button
      type="button"
      onClick={() => onSelect(task)}
      className={`group relative flex w-full flex-col justify-between rounded-xl border-2 p-3 text-left transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${status.cardBorder} ${status.cardBg}`}
    >
      {/* Topo: Número da ordem + Nome do procedimento */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="shrink-0 font-mono text-xs font-bold tracking-tight text-slate-500">
            {task.code}
          </span>
          <h3 className="truncate text-sm font-semibold leading-snug text-slate-900">
            {task.procedureName}
          </h3>
        </div>
        <span
          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${status.dot}`}
          title={status.label}
        />
      </div>

      {/* Base: Solicitante + Tempo estimado */}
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
