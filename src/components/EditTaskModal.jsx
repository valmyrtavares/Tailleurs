import { useEffect, useState } from 'react';
import { X, Calendar, Scissors, Save, AlertTriangle, Hash } from 'lucide-react';
import { PRIORITY_CONFIG, PRIORITY_ORDER } from '../constants/workflow';
import { normalizeTaskItems, summarizeTaskItems } from '../utils/taskItems';
import GarmentItemsBuilder from './GarmentItemsBuilder';

export default function EditTaskModal({
  task,
  garmentTypes,
  garmentColors = [],
  onClose,
  onSave,
}) {
  const [code, setCode] = useState('');
  const [items, setItems] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [tailor, setTailor] = useState('');
  const [priority, setPriority] = useState('normal');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!task) return;
    setCode(task.code || '');
    setItems(normalizeTaskItems(task));
    setActiveIndex(0);
    setTailor(task.tailor === 'A definir' ? '' : task.tailor || '');
    setPriority(task.priority || 'normal');
    setDueDate(task.dueDate || '');
    setError('');
  }, [task]);

  if (!task) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const invalidIdx = items.findIndex(
      (item) => !item.garmentTypeId || (item.procedures || []).length === 0
    );
    if (invalidIdx !== -1) {
      setActiveIndex(invalidIdx);
      setError(
        `Complete a Peça ${invalidIdx + 1} (tipo de peça e ao menos 1 procedimento) ou remova-a.`
      );
      return;
    }

    const cleanCode = code.trim();
    if (!cleanCode) {
      setError('O ID do pedido não pode ficar vazio.');
      return;
    }

    setSaving(true);
    try {
      const summary = summarizeTaskItems(items);
      await onSave(task.id, {
        ...summary,
        code: cleanCode,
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
            <label
              htmlFor="edit-task-code"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              <Hash className="h-3.5 w-3.5" />
              ID do pedido
            </label>
            <input
              id="edit-task-code"
              type="text"
              required
              maxLength={20}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError('');
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <GarmentItemsBuilder
            items={items}
            activeIndex={activeIndex}
            garmentTypes={garmentTypes}
            garmentColors={garmentColors}
            onChangeItems={setItems}
            onChangeActiveIndex={setActiveIndex}
            onErrorClear={() => setError('')}
          />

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
