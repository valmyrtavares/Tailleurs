import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Shirt,
  Clock,
  AlertTriangle,
  Calendar,
  Send,
  FileText,
  User,
} from 'lucide-react';
import { PRIORITY_CONFIG, PRIORITY_ORDER } from '../constants/workflow';
import { formatDuration } from '../utils/queueScheduler';
import TaskImagePicker from './TaskImagePicker';
import { MAX_NOTE_LENGTH } from './TaskNotesSection';

export default function NewTaskModal({
  isOpen,
  garmentTypes,
  currentUser,
  onClose,
  onSubmit,
}) {
  const [selectedGarmentId, setSelectedGarmentId] = useState('');
  const [selectedProcedures, setSelectedProcedures] = useState([]);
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

  const selectedGarment = useMemo(
    () => garmentTypes.find((g) => g.id === selectedGarmentId) || null,
    [garmentTypes, selectedGarmentId]
  );

  const availableProcedures = useMemo(() => {
    if (!selectedGarment) return [];
    const chosenIds = new Set(selectedProcedures.map((p) => p.id));
    return (selectedGarment.procedures || []).filter((p) => !chosenIds.has(p.id));
  }, [selectedGarment, selectedProcedures]);

  const totalMinutes = useMemo(
    () => selectedProcedures.reduce((acc, p) => acc + (Number(p.durationMinutes) || 0), 0),
    [selectedProcedures]
  );

  if (!isOpen) return null;

  function handleGarmentChange(newGarmentId) {
    setSelectedGarmentId(newGarmentId);
    setSelectedProcedures([]);
    setError('');
  }

  function handleAddProcedure(procedureId) {
    if (!procedureId || !selectedGarment) return;
    const proc = (selectedGarment.procedures || []).find((p) => p.id === procedureId);
    if (!proc || selectedProcedures.some((item) => item.id === proc.id)) return;
    setSelectedProcedures((prev) => [...prev, proc]);
    setError('');
  }

  function handleRemoveProcedure(procedureId) {
    setSelectedProcedures((prev) => prev.filter((item) => item.id !== procedureId));
  }

  function resetForm() {
    setSelectedGarmentId('');
    setSelectedProcedures([]);
    setNotes('');
    setPriority('normal');
    setDueDate('');
    setImageFiles([]);
    setError('');
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    setError('');

    if (!selectedGarment) {
      setError('Selecione o tipo de peça primeiro.');
      return;
    }
    if (selectedProcedures.length === 0) {
      setError('Adicione pelo menos um procedimento para montar a tarefa.');
      return;
    }
    if (PRIORITY_CONFIG[priority]?.requiresApproval && !dueDate) {
      setError('Informe a data de entrega para pedidos urgentes ou passar na frente.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        garmentTypeId: selectedGarment.id,
        garmentTypeName: selectedGarment.name,
        procedures: selectedProcedures,
        durationMinutes: totalMinutes,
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

          {/* 1. Tipo de Peça */}
          <div>
            <label
              htmlFor="garment-type-select"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              <Shirt className="h-3.5 w-3.5" />
              1. Tipo de peça
            </label>
            <select
              id="garment-type-select"
              value={selectedGarmentId}
              onChange={(e) => handleGarmentChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="">Selecione a peça de roupa...</option>
              {garmentTypes.map((garment) => (
                <option key={garment.id} value={garment.id}>
                  {garment.name}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Procedimentos com balões */}
          {selectedGarment && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                2. Procedimentos da peça
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5">
                  <Shirt className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {selectedGarment.name}
                  </span>
                </div>

                <select
                  aria-label="Selecionar procedimento"
                  value=""
                  onChange={(e) => handleAddProcedure(e.target.value)}
                  disabled={availableProcedures.length === 0}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="">
                    {availableProcedures.length > 0
                      ? '+ Adicionar procedimento...'
                      : 'Todos adicionados'}
                  </option>
                  {availableProcedures.map((proc) => (
                    <option key={proc.id} value={proc.id}>
                      {proc.name} ({formatDuration(proc.durationMinutes)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedProcedures.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedProcedures.map((proc) => (
                    <span
                      key={proc.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white py-1 pl-3 pr-1.5 text-xs font-semibold text-slate-800 shadow-2xs"
                    >
                      <span>{proc.name}</span>
                      <span className="font-mono text-[11px] font-medium text-slate-500">
                        {formatDuration(proc.durationMinutes)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveProcedure(proc.id)}
                        className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-red-100 hover:text-red-600"
                        aria-label={`Remover ${proc.name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2.5 text-xs text-slate-500">
                  Escolha um ou mais procedimentos ao lado para montar os balões da tarefa.
                </p>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs">
                <span className="font-medium text-slate-600">
                  {selectedProcedures.length}{' '}
                  {selectedProcedures.length === 1 ? 'procedimento' : 'procedimentos'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 font-semibold text-white">
                  <Clock className="h-3.5 w-3.5" />
                  Total: {formatDuration(totalMinutes)}
                </span>
              </div>
            </div>
          )}

          {/* 3. Prazo / Prioridade */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              3. Prazo e prioridade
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

          {/* 4. Consideração inicial (máx. 50 chars) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="new-task-notes"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                <FileText className="h-3.5 w-3.5" />
                4. Considerações (máx. {MAX_NOTE_LENGTH} chars)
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

          {/* 5. Fotos da peça pelo celular */}
          <TaskImagePicker files={imageFiles} onChange={setImageFiles} />

          <div className="pt-1 pb-2">
            <button
              type="submit"
              disabled={submitting || !selectedGarment || selectedProcedures.length === 0}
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
