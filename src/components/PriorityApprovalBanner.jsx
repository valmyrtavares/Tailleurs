import { useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Calendar } from 'lucide-react';
import {
  PRIORITY_CONFIG,
  canReviewPriority,
  getRoleLabel,
} from '../constants/workflow';

function formatDueDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function PriorityApprovalBanner({ task, currentUser, onReviewPriority }) {
  const [submitting, setSubmitting] = useState(false);

  const priority = task?.priority || 'normal';
  const priorityCfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.normal;
  const approval = task?.priorityApproval || { status: 'nao_aplicavel' };
  const formattedDue = formatDueDate(task?.dueDate);

  if (priority === 'normal' && !formattedDue) return null;

  const isReviewer = canReviewPriority(currentUser?.role);
  const isPending = priorityCfg.requiresApproval && approval.status === 'pendente';

  async function handleDecision(decision) {
    setSubmitting(true);
    try {
      await onReviewPriority(task.id, decision);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`rounded-2xl border p-3.5 ${
        isPending
          ? 'border-amber-300 bg-amber-50/90'
          : approval.status === 'aprovado'
          ? 'border-emerald-200 bg-emerald-50/80'
          : approval.status === 'recusado'
          ? 'border-slate-200 bg-slate-50'
          : 'border-slate-200 bg-slate-50/70'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle
            className={`h-4 w-4 shrink-0 ${
              priority === 'passar_na_frente'
                ? 'text-rose-600'
                : priority === 'urgente'
                ? 'text-amber-600'
                : 'text-slate-500'
            }`}
          />
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${priorityCfg.badgeClass}`}
          >
            {priorityCfg.label}
          </span>
        </div>

        {formattedDue && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            Entrega: {formattedDue}
          </span>
        )}
      </div>

      {priorityCfg.requiresApproval && (
        <div className="mt-2.5 text-xs">
          {isPending && (
            <>
              <p className="font-medium text-amber-900">
                Aguardando avaliação do alfaiate ou gerente para passar na frente na fila.
              </p>
              {isReviewer && (
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('aprovado')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Aprovar prioridade
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('recusado')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Manter normal
                  </button>
                </div>
              )}
            </>
          )}

          {approval.status === 'aprovado' && (
            <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              Prioridade aprovada por {approval.reviewedBy} (
              {getRoleLabel(approval.reviewedRole)})
            </p>
          )}

          {approval.status === 'recusado' && (
            <p className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <XCircle className="h-4 w-4 shrink-0 text-slate-500" />
              Mantido na fila normal por {approval.reviewedBy} (
              {getRoleLabel(approval.reviewedRole)})
            </p>
          )}
        </div>
      )}
    </div>
  );
}
