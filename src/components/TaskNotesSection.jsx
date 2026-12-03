import { useState } from 'react';
import { FileText, Send, User } from 'lucide-react';
import { formatTimestamp } from '../utils/queueScheduler';

export const MAX_NOTE_LENGTH = 50;

function normalizeNotes(task) {
  const list = Array.isArray(task?.notesList) ? [...task.notesList] : [];
  const legacyText = (task?.notes || '').trim().slice(0, MAX_NOTE_LENGTH);

  if (legacyText) {
    const alreadyPresent = list.some(
      (item) => (item.text || '').trim() === legacyText
    );
    if (!alreadyPresent) {
      list.unshift({
        id: 'legacy-note',
        text: legacyText,
        authorName: task.requester || 'Solicitante',
        createdAt: task.timestamps?.aguardando || task.created_at || null,
      });
    }
  }
  return list;
}

export default function TaskNotesSection({ task, onAddNote }) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const notes = normalizeNotes(task);
  const trimmed = text.trim();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onAddNote(task.id, trimmed.slice(0, MAX_NOTE_LENGTH));
      setText('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <FileText className="h-3.5 w-3.5" />
          Considerações / Anotações ({notes.length})
        </span>
      </div>

      {/* Lista de anotações exibidas fora do campo, com nome do agente ao lado */}
      {notes.length > 0 ? (
        <ul className="mb-3 space-y-2">
          {notes.map((note, idx) => (
            <li
              key={note.id || idx}
              className="flex items-start justify-between gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-2.5"
            >
              <p className="min-w-0 break-words text-sm font-medium text-slate-900">
                {note.text}
              </p>
              <div className="shrink-0 text-right">
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                  <User className="h-3 w-3 text-slate-400" />
                  {note.authorName}
                </span>
                {note.createdAt && (
                  <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                    {formatTimestamp(note.createdAt)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3 py-2.5 text-xs text-slate-500">
          Nenhuma anotação registrada ainda.
        </p>
      )}

      {/* Input para adicionar nova anotação (máx. 50 caracteres) */}
      <form onSubmit={handleSubmit} className="space-y-1.5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            maxLength={MAX_NOTE_LENGTH}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Adicionar anotação curta (máx. 50 chars)..."
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!trimmed || submitting}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white transition active:scale-[0.97] hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            Adicionar
          </button>
        </div>
        <div className="flex justify-end">
          <span
            className={`font-mono text-[11px] font-medium ${
              text.length >= MAX_NOTE_LENGTH ? 'text-amber-600' : 'text-slate-400'
            }`}
          >
            {text.length}/{MAX_NOTE_LENGTH}
          </span>
        </div>
      </form>
    </div>
  );
}
