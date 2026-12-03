import { useEffect, useState } from 'react';
import {
  X,
  AlertTriangle,
  Calendar,
  Send,
  FileText,
  User,
  Hash,
} from 'lucide-react';
import { PRIORITY_CONFIG, PRIORITY_ORDER } from '../constants/workflow';
import { createEmptyGarmentItem, summarizeTaskItems } from '../utils/taskItems';
import GarmentItemsBuilder from './GarmentItemsBuilder';
import TaskImagePicker from './TaskImagePicker';
import { MAX_NOTE_LENGTH } from './TaskNotesSection';

export default function NewTaskModal({
  isOpen,
  garmentTypes,
  garmentColors = [],
  currentUser,
  onClose,
  onSubmit,
}) {
  const [customCode, setCustomCode] = useState('');
  const [items, setItems] = useState([createEmptyGarmentItem()]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState('normal');
  const [dueDate, setDueDate] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function resetForm() {
    setCustomCode('');
    setItems([createEmptyGarmentItem()]);
    setActiveIndex(0);
    setNotes('');
    setPriority('normal');
    setDueDate('');
    setImageFiles([]);
    setError('');
  }

  const allItemsValid =
    items.length > 0 &&
    items.every(
      (item) => item.garmentTypeId && (item.procedures || []).length > 0
    );

  async function handleFormSubmit(e) {
    e.preventDefault();
    setError('');

    const invalidIdx = items.findIndex(
      (item) => !item.garmentTypeId || (item.procedures || []).length === 0
    );
    if (invalidIdx !== -1) {
      setActiveIndex(invalidIdx);
      setError(
        `Complete a Peça ${invalidIdx + 1} (selecione o tipo de peça e ao menos 1 procedimento) ou remova-a.`
      );
      return;
    }

    if (PRIORITY_CONFIG[priority]?.requiresApproval && !dueDate) {
      setError('Informe a data de entrega para pedidos urgentes ou passar na frente.');
      return;
    }

    setSubmitting(true);
    try {
      const summary = summarizeTaskItems(items);
      await onSubmit({
        ...summary,
        customCode: customCode.trim(),
        notes: notes.trim().slice(0, MAX_NOTE_LENGTH),
        priority,
        dueDate: dueDate || null,
        imageFiles,
      });
      resetForm();
      onClose();
    } catch (err) {
      setError(err?.message || 'Erro ao enviar pedido para o Firebase.');
    } finally {
      setSubmitting(false);
    }
  }

  const priorityCfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.normal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-task-modal-title"
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2
              id="new-task-modal-title"
              className="text-base font-bold text-slate-900"
            >
              Novo Pedido de Ajuste
            </h2>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
              <User className="h-3.5 w-3.5" />
              Solicitante: <strong className="text-slate-800">{currentUser?.name}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar formulário"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {/* ID do pedido opcional */}
          <div>
            <label
              htmlFor="new-task-code"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              <Hash className="h-3.5 w-3.5" />
              ID do pedido (opcional)
            </label>
            <input
              id="new-task-code"
              type="text"
              maxLength={20}
              value={customCode}
              onChange={(e) => {
                setCustomCode(e.target.value);
                setError('');
              }}
              placeholder="Deixe vazio para gerar automaticamente"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {/* 1. Múltiplas peças com accordion */}
          <GarmentItemsBuilder
            items={items}
            activeIndex={activeIndex}
            garmentTypes={garmentTypes}
            garmentColors={garmentColors}
            onChangeItems={setItems}
            onChangeActiveIndex={setActiveIndex}
            onErrorClear={() => setError('')}
          />

          {/* 2. Prazo / Prioridade */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Prazo e prioridade
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITY_ORDER.map((key) => {
                const cfg = PRIORITY_CONFIG[key];
                const active = priority === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPriority(key)}
                    className={`rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition active:scale-[0.98] ${
                      active ? cfg.buttonActive : cfg.buttonIdle
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>

            {priorityCfg.requiresApproval && (
              <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                Pedidos marcados como <strong>{priorityCfg.label}</strong> precisam ser avaliados pelo <strong>alfaiate ou gerente</strong> para passar na frente.
              </p>
            )}

            <div className="mt-3">
              <label
                htmlFor="task-due-date"
                className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600"
              >
                <Calendar className="h-3.5 w-3.5" />
                Data de entrega {priorityCfg.requiresApproval ? '(obrigatória)' : '(opcional)'}
              </label>
              <input
                id="task-due-date"
                type="date"
                required={priorityCfg.requiresApproval}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* 3. Consideração inicial (máx. 50 chars) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="new-task-notes"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                <FileText className="h-3.5 w-3.5" />
                Considerações (máx. {MAX_NOTE_LENGTH} chars)
              </label>
              <span className="font-mono text-[11px] font-medium text-slate-400">
                {notes.length}/{MAX_NOTE_LENGTH}
              </span>
            </div>
            <input
              id="new-task-notes"
              type="text"
              maxLength={MAX_NOTE_LENGTH}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Camisa de linho, atenção à dobra"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {/* 4. Fotos da peça pelo celular */}
          <TaskImagePicker files={imageFiles} onChange={setImageFiles} />

          <div className="pt-1 pb-2">
            <button
              type="submit"
              disabled={submitting || !allItemsValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? imageFiles.length > 0
                  ? 'Enviando pedido e fotos...'
                  : 'Enviando para a fila...'
                : 'Enviar para a fila'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
