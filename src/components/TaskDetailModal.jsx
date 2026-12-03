import { useEffect, useState } from 'react';
import {
  X,
  Clock,
  User,
  Scissors,
  Shirt,
  Calendar,
  Lock,
  Pencil,
  Trash2,
  Ban,
} from 'lucide-react';
import {
  STATUS_CONFIG,
  TASK_STATUS_ORDER,
  canReviewPriority,
} from '../constants/workflow';
import { formatDuration, formatTimestamp } from '../utils/queueScheduler';
import { formatGarmentLabel, normalizeTaskItems } from '../utils/taskItems';
import PriorityApprovalBanner from './PriorityApprovalBanner';
import TaskQueueOrderControl from './TaskQueueOrderControl';
import TaskStatusControls from './TaskStatusControls';
import TaskNotesSection from './TaskNotesSection';
import TaskImageGallery from './TaskImageGallery';

export default function TaskDetailModal({
  task,
  totalTasks,
  currentUser,
  onClose,
  onUpdateStatus,
  onOpenEdit,
  onDeleteTask,
  onAddNote,
  onMoveToPosition,
  onReviewPriority,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
  }, [task?.id]);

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
  const items = normalizeTaskItems(task);

  const headerTitle =
    items.length > 1
      ? `${items.length} peças neste pedido`
      : formatGarmentLabel(items[0]);

  async function handleConfirmDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await onDeleteTask(task.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  }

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
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white"
                title="Número único fixo da tarefa"
              >
                ID #{task.code}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                Fila {queuePos}º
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
              {headerTitle}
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

        {/* Barra Editar / Excluir (somente Alfaiate e Gerente) */}
        {canManageTask && (
          <div className="flex items-center justify-end gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-2.5">
            <button
              type="button"
              onClick={() => onOpenEdit(task)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar tarefa
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Excluir
            </button>
          </div>
        )}

        {/* Conteúdo rolável */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {task.status === 'recusado' && task.rejectionReason && (
            <div className="rounded-2xl border border-purple-300 bg-purple-50 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-900">
                <Ban className="h-4 w-4 text-purple-700" />
                Tarefa recusada
              </p>
              <p className="mt-1 text-sm font-semibold text-purple-950">
                {task.rejectionReason}
              </p>
              {task.rejectedBy && (
                <p className="mt-1 text-[11px] font-medium text-purple-700">
                  Recusada por {task.rejectedBy}
                </p>
              )}
            </div>
          )}

          <PriorityApprovalBanner
            task={task}
            currentUser={currentUser}
            onReviewPriority={onReviewPriority}
          />

          {/* Peças separadas individualmente (sem misturar procedimentos) */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {items.length > 1
                ? `Peças do pedido (${items.length})`
                : 'Peça e procedimentos'}
            </p>
            {items.map((item, idx) => (
              <div
                key={item.id || idx}
                className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {items.length > 1 && (
                      <span className="shrink-0 rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        Peça {idx + 1}
                      </span>
                    )}
                    {item.colorHex ? (
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                        style={{ backgroundColor: item.colorHex }}
                      />
                    ) : (
                      <Shirt className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <span className="truncate text-sm font-bold text-slate-900">
                      {formatGarmentLabel(item)}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-600">
                    {formatDuration(item.durationMinutes)}
                  </span>
                </div>

                {item.procedures.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {item.procedures.map((proc) => (
                      <span
                        key={proc.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                      >
                        <span>{proc.name}</span>
                        <span className="font-mono text-[11px] font-medium text-slate-500">
                          {formatDuration(proc.durationMinutes)}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Controles de Status e Fila (Alfaiate / Gerente) */}
          {canManageTask ? (
            <>
              <TaskStatusControls task={task} onUpdateStatus={onUpdateStatus} />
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
                Apenas <strong>alfaiate</strong> ou <strong>gerente</strong> podem editar, excluir, alterar status ou reordenar a fila. Você pode adicionar novas anotações abaixo.
              </span>
            </div>
          )}

          {/* Envolvidos */}
          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-2">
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
                if (statusKey === 'recusado' && !ts) return null;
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

          <TaskNotesSection task={task} onAddNote={onAddNote} />
          <TaskImageGallery images={task.images || []} />
        </div>
      </div>

      {/* Popup de confirmação de exclusão */}
      {confirmingDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4"
          onClick={() => setConfirmingDelete(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-red-600">
              <Trash2 className="h-5 w-5" />
              <h3 className="text-base font-bold text-slate-900">
                Excluir tarefa ID #{task.code}?
              </h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Essa ação remove a tarefa <strong>{headerTitle}</strong> da fila e exclui as fotos anexadas. O registro ficará salvo no histórico.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmingDelete(false)}
                className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Excluindo...' : 'Sim, excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
