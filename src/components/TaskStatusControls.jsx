import { useState } from 'react';
import { Ban } from 'lucide-react';
import {
  REJECTION_SUGGESTIONS,
  STATUS_CONFIG,
  TASK_STATUS_ORDER,
} from '../constants/workflow';

export default function TaskStatusControls({ task, onUpdateStatus }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState(task?.rejectionReason || '');
  const [submitting, setSubmitting] = useState(false);

  async function handleStatusClick(statusKey) {
    if (statusKey === 'recusado') {
      setRejecting(true);
      setReason(task?.rejectionReason || '');
      return;
    }
    setRejecting(false);
    await onUpdateStatus(task.id, statusKey);
  }

  async function handleConfirmReject(e) {
    e.preventDefault();
    const clean = reason.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      await onUpdateStatus(task.id, 'recusado', { rejectionReason: clean });
      setRejecting(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Alterar status da tarefa
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {TASK_STATUS_ORDER.map((statusKey) => {
          const cfg = STATUS_CONFIG[statusKey];
          const isActive = task.status === statusKey;
          return (
            <button
              key={statusKey}
              type="button"
              onClick={() => handleStatusClick(statusKey)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition-all active:scale-[0.97] ${
                isActive ? cfg.buttonActive : cfg.buttonIdle
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${isActive ? 'bg-white' : cfg.dot}`}
              />
              {cfg.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Formulário obrigatório de justificativa quando marcar como Recusado */}
      {rejecting && (
        <form
          onSubmit={handleConfirmReject}
          className="mt-3 rounded-2xl border border-purple-200 bg-purple-50/90 p-3.5"
        >
          <p className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
            <Ban className="h-4 w-4 text-purple-700" />
            Justificativa obrigatória para recusar a peça
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {REJECTION_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setReason(suggestion)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  reason === suggestion
                    ? 'border-purple-700 bg-purple-700 text-white'
                    : 'border-purple-200 bg-white text-purple-800 hover:bg-purple-100'
                }`}
              >
                {suggestion}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            maxLength={120}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Descreva o motivo (ex.: peça suja, sem condições de trabalhar)..."
            className="mt-2.5 w-full rounded-xl border border-purple-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-700 focus:outline-none"
          />

          <div className="mt-2.5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejecting(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!reason.trim() || submitting}
              className="rounded-lg bg-purple-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
            >
              {submitting ? 'Salvando...' : 'Confirmar recusa'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
