import { useEffect, useMemo, useState } from 'react';
import { History, X, User } from 'lucide-react';
import { ACTIVITY_TYPES, getRoleLabel } from '../constants/workflow';
import { formatTimestamp } from '../utils/queueScheduler';

const FILTER_OPTIONS = [
  { key: 'all', label: 'Tudo' },
  { key: 'criado', label: 'Entradas' },
  { key: 'fila', label: 'Fila' },
  { key: 'status', label: 'Status' },
  { key: 'recusado', label: 'Recusados' },
  { key: 'comentario', label: 'Comentários' },
  { key: 'editado', label: 'Editados' },
  { key: 'excluido', label: 'Excluídos' },
];

export default function ActivityLogModal({ isOpen, logs, onClose }) {
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredLogs = useMemo(() => {
    if (typeFilter === 'all') return logs;
    return logs.filter((item) => item.type === typeFilter);
  }, [logs, typeFilter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-log-title"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-slate-700" />
            <div>
              <h2 id="activity-log-title" className="text-base font-bold text-slate-900">
                Histórico de Movimentações
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                Entradas, fila, status, comentários, edições e exclusões
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar histórico"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filtros por tipo de evento */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setTypeFilter(opt.key)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                typeFilter === opt.key
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Lista cronológica */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {filteredLogs.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-500">
                Nenhuma movimentação registrada para este filtro.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filteredLogs.map((entry) => {
                const typeCfg = ACTIVITY_TYPES[entry.type] || {
                  label: entry.type || 'Evento',
                  badge: 'bg-slate-100 text-slate-700',
                };
                return (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${typeCfg.badge}`}
                        >
                          {typeCfg.label}
                        </span>
                        {entry.taskCode && (
                          <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                            ID #{entry.taskCode}
                          </span>
                        )}
                        {entry.taskTitle && (
                          <span className="truncate text-xs font-semibold text-slate-800">
                            {entry.taskTitle}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatTimestamp(entry.createdAt)}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm text-slate-800">{entry.summary}</p>

                    <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <User className="h-3 w-3" />
                      <span>
                        {entry.actorName} ({getRoleLabel(entry.actorRole)})
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
