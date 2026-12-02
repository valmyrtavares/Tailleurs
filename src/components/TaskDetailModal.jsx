import { useEffect } from 'react';
import {
  X,
  Clock,
  User,
  Scissors,
  Shirt,
  Calendar,
  Lock,
} from 'lucide-react';
import {
  STATUS_CONFIG,
  TASK_STATUS_ORDER,
  canReviewPriority,
} from '../constants/workflow';
import { formatDuration, formatTimestamp } from '../utils/queueScheduler';
import PriorityApprovalBanner from './PriorityApprovalBanner';
import TaskQueueOrderControl from './TaskQueueOrderControl';
import TaskNotesSection from './TaskNotesSection';
import TaskImageGallery from './TaskImageGallery';

export default function TaskDetailModal({
  task,
  totalTasks,
  currentUser,
  onClose,
  onUpdateStatus,
  onAddNote,
  onMoveToPosition,
  onReviewPriority,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!task) return null;

  const canManageTask = canReviewPriority(currentUser?.role);
  const currentStatus = STATUS_CONFIG[task.status] || STATUS_CONFIG.aguardando;
  const queuePos = task.queuePosition ?? task.queueOrder ?? 1;

  const proceduresList =
    Array.isArray(task.procedures) && task.procedures.length > 0
      ? task.procedures
      : task.procedureName
      ? [{ id: 'legacy', name: task.procedureName, durationMinutes: task.durationMinutes }]
      : [];

  const title = task.garmentTypeName || task.procedureName || 'Detalhes da tarefa';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`h-2 w-full ${currentStatus.accentBar}`} />

        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                Fila #{queuePos}
              </span>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                OS {task.code}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${currentStatus.badgeBg}`}
              >
                <span className={`h-2 w-2 rounded-full ${currentStatus.dot}`} />
                {currentStatus.label}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(task.durationMinutes)}
              </span>
            </div>
            <h2
              id="task-modal-title"
              className="mt-2 text-lg font-bold leading-snug text-slate-900"
            >
              {title}
            </h2>
            {task.scheduledDayLabel && (
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Previsto para {task.scheduledDayLabel}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar detalhes"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Banner de Prioridade e Aprovação */}
          <PriorityApprovalBanner
            task={task}
            currentUser={currentUser}
            onReviewPriority={onReviewPriority}
          />

          {/* Procedimentos */}
          {proceduresList.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Procedimentos ({proceduresList.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {proceduresList.map((proc) => (
                  <span
                    key={proc.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800"
                  >
                    <span>{proc.name}</span>
                    <span className="font-mono text-[11px] font-medium text-slate-500">
                      {formatDuration(proc.durationMinutes)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Controle de Status + Reordenação (somente Alfaiate e Gerente) */}
          {canManageTask ? (
            <>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Alterar status da tarefa
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TASK_STATUS_ORDER.map((statusKey) => {
                    const cfg = STATUS_CONFIG[statusKey];
                    const isActive = task.status === statusKey;
                    return (
                      <button
                        key={statusKey}
                        type="button"
                        onClick={() => onUpdateStatus(task.id, statusKey)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition-all active:scale-[0.97] ${
                          isActive ? cfg.buttonActive : cfg.buttonIdle
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isActive ? 'bg-white' : cfg.dot
                          }`}
                        />
                        {cfg.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <TaskQueueOrderControl
                task={task}
                totalTasks={totalTasks}
                onMoveToPosition={onMoveToPosition}
              />
            </>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600">
              <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                Modo visualização: apenas <strong>alfaiate</strong> ou <strong>gerente</strong> podem alterar o status ou a posição na fila.
              </span>
            </div>
          )}

          {/* Resumo da peça e envolvidos */}
          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-2">
            {(task.garmentTypeName || task.garment) && (
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <Shirt className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Peça</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {task.garmentTypeName || task.garment}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <p className="text-[11px] font-medium text-slate-500">Vendedor / Solicitante</p>
                <p className="text-sm font-semibold text-slate-900">{task.requester}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <p className="text-[11px] font-medium text-slate-500">Alfaiate / Costureira</p>
                <p className="text-sm font-semibold text-slate-900">
                  {task.tailor || 'A definir'}
                </p>
              </div>
            </div>
          </div>

          {/* Horários por fase */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Controle de horários por fase
            </p>
            <div className="grid grid-cols-2 gap-2">
              {TASK_STATUS_ORDER.map((statusKey) => {
                const cfg = STATUS_CONFIG[statusKey];
                const ts = task.timestamps?.[statusKey];
                return (
                  <div
                    key={statusKey}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${cfg.dot}`} />
                      <span className="truncate text-xs font-medium text-slate-700">
                        {cfg.shortLabel}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-medium text-slate-500">
                      {formatTimestamp(ts)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Anotações fora do campo (máx. 50 chars + nome do agente) */}
          <TaskNotesSection task={task} onAddNote={onAddNote} />

          {/* Imagens com zoom */}
          <TaskImageGallery images={task.images || []} />
        </div>
      </div>
    </div>
  );
}
