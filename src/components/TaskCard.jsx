import { Clock, AlertTriangle, Camera, Ban, Layers } from 'lucide-react';
import { PRIORITY_CONFIG, STATUS_CONFIG } from '../constants/workflow';
import { formatDuration } from '../utils/queueScheduler';
import { formatGarmentLabel, normalizeTaskItems } from '../utils/taskItems';

function getSingleItemTitle(item) {
  if (Array.isArray(item.procedures) && item.procedures.length > 0) {
    const first = item.procedures[0].name;
    const extra = item.procedures.length - 1;
    return extra > 0 ? `${first} +${extra}` : first;
  }
  return item.garmentTypeName || 'Ajuste';
}

export default function TaskCard({ task, onSelect }) {
  const status = STATUS_CONFIG[task.status] || STATUS_CONFIG.aguardando;
  const priority = task.priority || 'normal';
  const priorityCfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.normal;
  const approvalStatus = task.priorityApproval?.status;
  const showPriorityTag =
    task.status !== 'recusado' &&
    priority !== 'normal' &&
    approvalStatus !== 'recusado';
  const hasImages = Array.isArray(task.images) && task.images.length > 0;
  const queuePos = task.queuePosition ?? task.queueOrder ?? 1;
  const items = normalizeTaskItems(task);
  const isMultiPiece = items.length > 1;

  return (
    <button
      type="button"
      onClick={() => onSelect(task)}
      className={`group relative flex w-full flex-col justify-between rounded-xl border-2 p-3 text-left transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${status.cardBorder} ${status.cardBg}`}
    >
      {/* Topo: ID único fixo + Posição na fila + Status */}
      <div>
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <span
              className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
              title="Número único fixo da tarefa"
            >
              ID {task.code}
            </span>
            <span
              className="rounded-md bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 ring-1 ring-slate-300/80"
              title="Posição atual na fila"
            >
              Fila {queuePos}º
            </span>
          </div>
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${status.dot}`}
            title={status.label}
          />
        </div>

        {isMultiPiece ? (
          <div className="mt-1.5 space-y-0.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-900/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-800">
              <Layers className="h-2.5 w-2.5" />
              {items.length} peças
            </span>
            <p className="truncate text-xs font-semibold text-slate-900">
              {items.map((it) => formatGarmentLabel(it)).join(' · ')}
            </p>
          </div>
        ) : (
          <>
            <h3 className="mt-1.5 truncate text-sm font-semibold leading-snug text-slate-900">
              {getSingleItemTitle(items[0])}
            </h3>
            {items[0]?.garmentTypeName && (
              <p className="truncate text-[11px] font-medium text-slate-600">
                {formatGarmentLabel(items[0])}
              </p>
            )}
          </>
        )}
      </div>

      {/* Selo de Recusado ou Prioridade */}
      {task.status === 'recusado' && task.rejectionReason ? (
        <div className="mt-1.5 flex items-center gap-1 rounded-md border border-purple-300 bg-purple-100/90 px-1.5 py-0.5 text-[10px] font-bold text-purple-900">
          <Ban className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{task.rejectionReason}</span>
        </div>
      ) : (
        showPriorityTag && (
          <div className="mt-1.5 flex items-center gap-1">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${priorityCfg.badgeClass}`}
            >
              <AlertTriangle className="h-2.5 w-2.5" />
              {priorityCfg.label}
              {approvalStatus === 'pendente' ? ' · Pendente' : ''}
            </span>
          </div>
        )
      )}

      {/* Base: Solicitante + Foto + Tempo total */}
      <div className="mt-2 flex items-center justify-between gap-1.5 text-xs">
        <span className="truncate font-medium text-slate-700">
          req <span className="font-semibold text-slate-900">{task.requester}</span>
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {hasImages && (
            <span
              className="inline-flex items-center rounded-md bg-white/80 p-1 text-slate-500 ring-1 ring-slate-200/80"
              title={`${task.images.length} foto(s)`}
            >
              <Camera className="h-3 w-3" />
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-md bg-white/80 px-1.5 py-0.5 font-medium text-slate-600 ring-1 ring-slate-200/80">
            <Clock className="h-3 w-3 text-slate-400" />
            {formatDuration(task.durationMinutes)}
          </span>
        </div>
      </div>
    </button>
  );
}
