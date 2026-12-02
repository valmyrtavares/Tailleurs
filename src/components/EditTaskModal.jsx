import { useEffect, useMemo, useState } from 'react';
import { X, Shirt, Clock, Calendar, Scissors, Save, AlertTriangle } from 'lucide-react';
import { PRIORITY_CONFIG, PRIORITY_ORDER } from '../constants/workflow';
import { formatDuration } from '../utils/queueScheduler';

export default function EditTaskModal({ task, garmentTypes, onClose, onSave }) {
  const [selectedGarmentId, setSelectedGarmentId] = useState(task?.garmentTypeId || '');
  const [selectedProcedures, setSelectedProcedures] = useState(task?.procedures || []);
  const [tailor, setTailor] = useState(task?.tailor || '');
  const [priority, setPriority] = useState(task?.priority || 'normal');
  const [dueDate, setDueDate] = useState(task?.dueDate || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!task) return;
    setSelectedGarmentId(task.garmentTypeId || '');
    setSelectedProcedures(Array.isArray(task.procedures) ? task.procedures : []);
    setTailor(task.tailor === 'A definir' ? '' : task.tailor || '');
    setPriority(task.priority || 'normal');
    setDueDate(task.dueDate || '');
    setError('');
  }, [task]);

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

  if (!task) return null;

  function handleGarmentChange(newId) {
    setSelectedGarmentId(newId);
    setSelectedProcedures([]);
    setError('');
  }

  function handleAddProcedure(procId) {
    if (!procId || !selectedGarment) return;
    const proc = (selectedGarment.procedures || []).find((p) => p.id === procId);
    if (!proc || selectedProcedures.some((p) => p.id === proc.id)) return;
    setSelectedProcedures((prev) => [...prev, proc]);
  }

  function handleRemoveProcedure(procId) {
    setSelectedProcedures((prev) => prev.filter((p) => p.id !== procId));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!selectedGarment) {
      setError('Selecione o tipo de peça.');
      return;
    }
    if (selectedProcedures.length === 0) {
      setError('Mantenha pelo menos um procedimento na tarefa.');
      return;
    }

    setSaving(true);
    try {
      await onSave(task.id, {
        garmentTypeId: selectedGarment.id,
        garmentTypeName: selectedGarment.name,
        procedures: selectedProcedures,
        procedureName: selectedProcedures[0]?.name || 'Ajuste',
        durationMinutes: totalMinutes,
        tailor: tailor.trim() || 'A definir',
        priority,
        dueDate: dueDate || null,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center bg-slate-950/65 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
              ID #{task.code}
            </span>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">Editar Tarefa</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar edição"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Shirt className="h-3.5 w-3.5" />
              Tipo de peça
            </label>
            <select
              value={selectedGarmentId}
              onChange={(e) => handleGarmentChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="">Selecione a peça...</option>
              {garmentTypes.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {selectedGarment && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
              <select
                value=""
                onChange={(e) => handleAddProcedure(e.target.value)}
                disabled={availableProcedures.length === 0}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">
                  {availableProcedures.length > 0
                    ? '+ Adicionar procedimento...'
                    : 'Todos os procedimentos adicionados'}
                </option>
                {availableProcedures.map((proc) => (
                  <option key={proc.id} value={proc.id}>
                    {proc.name} ({formatDuration(proc.durationMinutes)})
                  </option>
                ))}
              </select>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedProcedures.map((proc) => (
                  <span
                    key={proc.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white py-1 pl-3 pr-1.5 text-xs font-semibold text-slate-800"
                  >
                    <span>{proc.name}</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatDuration(proc.durationMinutes)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveProcedure(proc.id)}
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-red-100 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="mt-3 flex justify-end border-t border-slate-200/80 pt-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
                  <Clock className="h-3.5 w-3.5" />
                  Total: {formatDuration(totalMinutes)}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Scissors className="h-3.5 w-3.5" />
              Alfaiate / Costureira responsável
            </label>
            <input
              type="text"
              value={tailor}
              onChange={(e) => setTailor(e.target.value)}
              placeholder="Ex.: Dona Marta"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Prioridade
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {PRIORITY_ORDER.map((key) => (
                  <option key={key} value={key}>
                    {PRIORITY_CONFIG[key].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Data de entrega
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2 pb-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Salvando...' : 'Salvar edição'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
