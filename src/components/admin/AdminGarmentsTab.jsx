import { useState } from 'react';
import {
  Plus,
  Shirt,
  Trash2,
  Clock,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import {
  deleteGarmentTypeInFirebase,
  saveGarmentTypeInFirebase,
  slugifyId,
} from '../../services/adminFirebase';
import { formatDuration } from '../../utils/queueScheduler';
import GarmentAttributesEditor from './GarmentAttributesEditor';

export default function AdminGarmentsTab({ garmentTypes }) {
  const [newGarmentName, setNewGarmentName] = useState('');
  const [creating, setCreating] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [procName, setProcName] = useState('');
  const [procMinutes, setProcMinutes] = useState('30');
  const [editingName, setEditingName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState('');

  function flash(msg) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2200);
  }

  async function handleCreateGarment(e) {
    e.preventDefault();
    const clean = newGarmentName.trim();
    if (!clean || creating) return;
    setCreating(true);
    try {
      const nextOrder =
        garmentTypes.reduce((max, g) => Math.max(max, Number(g.order) || 0), 0) + 1;
      const newId = await saveGarmentTypeInFirebase({
        name: clean,
        order: nextOrder,
        procedures: [],
      });
      setNewGarmentName('');
      setExpandedId(newId);
      setEditingName(clean);
      flash(`Peça "${clean}" criada! Adicione os reparos abaixo.`);
    } finally {
      setCreating(false);
    }
  }

  function handleToggleExpand(garment) {
    if (expandedId === garment.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(garment.id);
    setEditingName(garment.name);
    setProcName('');
    setProcMinutes('30');
  }

  async function handleRenameGarment(garment) {
    const clean = editingName.trim();
    if (!clean || clean === garment.name) return;
    setBusyId(garment.id);
    try {
      await saveGarmentTypeInFirebase({ ...garment, name: clean });
      flash('Nome da peça atualizado.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddProcedure(e, garment) {
    e.preventDefault();
    const clean = procName.trim();
    const mins = parseInt(procMinutes, 10);
    if (!clean || Number.isNaN(mins) || mins <= 0) return;

    setBusyId(garment.id);
    try {
      const newProc = {
        id: `${garment.id}-${slugifyId(clean)}-${Date.now().toString(36).slice(-3)}`,
        name: clean,
        durationMinutes: mins,
      };
      const nextProcedures = [...(garment.procedures || []), newProc];
      await saveGarmentTypeInFirebase({ ...garment, procedures: nextProcedures });
      setProcName('');
      setProcMinutes('30');
      flash(`Reparo "${clean}" adicionado.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemoveProcedure(garment, procId) {
    setBusyId(garment.id);
    try {
      const nextProcedures = (garment.procedures || []).filter((p) => p.id !== procId);
      await saveGarmentTypeInFirebase({ ...garment, procedures: nextProcedures });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveGarmentObject(updatedGarment) {
    setBusyId(updatedGarment.id);
    try {
      await saveGarmentTypeInFirebase(updatedGarment);
      flash(`"${updatedGarment.name}" atualizado no Firestore.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteGarment(garment) {
    const ok = window.confirm(
      `Excluir o tipo de peça "${garment.name}" do catálogo? Pedidos já criados não serão apagados.`
    );
    if (!ok) return;
    setBusyId(garment.id);
    try {
      await deleteGarmentTypeInFirebase(garment.id);
      if (expandedId === garment.id) setExpandedId(null);
      flash(`Peça "${garment.name}" excluída.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Formulário: Criar novo tipo de peça */}
      <form
        onSubmit={handleCreateGarment}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
      >
        <label
          htmlFor="new-garment-name"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Adicionar novo tipo de peça
        </label>
        <p className="mb-2.5 text-xs text-slate-500">
          Ex.: <em>Blazer sem botões</em>, <em>Blazer com botões</em>, <em>Colete</em>, <em>Vestido</em>
        </p>
        <div className="flex gap-2">
          <input
            id="new-garment-name"
            type="text"
            value={newGarmentName}
            onChange={(e) => setNewGarmentName(e.target.value)}
            placeholder="Nome do tipo de peça..."
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newGarmentName.trim() || creating}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Criar
          </button>
        </div>
      </form>

      {/* Lista de tipos de peça cadastrados */}
      <div className="space-y-2.5">
        {garmentTypes.map((garment) => {
          const isOpen = expandedId === garment.id;
          const procs = garment.procedures || [];
          return (
            <div
              key={garment.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
            >
              <button
                type="button"
                onClick={() => handleToggleExpand(garment)}
                className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-left hover:bg-slate-50"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Shirt className="h-4 w-4 shrink-0 text-slate-500" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {garment.name}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      {procs.length} {procs.length === 1 ? 'reparo' : 'reparos'} ·{' '}
                      {(garment.colors || []).length}{' '}
                      {(garment.colors || []).length === 1 ? 'cor' : 'cores'} ·{' '}
                      {(garment.subtypes || []).length}{' '}
                      {(garment.subtypes || []).length === 1 ? 'tipo' : 'tipos'}
                    </p>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </button>

              {isOpen && (
                <div className="space-y-4 border-t border-slate-100 bg-slate-50/70 p-4">
                  {/* Renomear ou excluir peça */}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={busyId === garment.id || editingName.trim() === garment.name}
                      onClick={() => handleRenameGarment(garment)}
                      className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                    >
                      Salvar nome
                    </button>
                    <button
                      type="button"
                      disabled={busyId === garment.id}
                      onClick={() => handleDeleteGarment(garment)}
                      className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                      title="Excluir peça"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Lista de reparos/procedimentos */}
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Reparos e tempos
                    </p>
                    {procs.length > 0 ? (
                      <ul className="space-y-1.5">
                        {procs.map((proc) => (
                          <li
                            key={proc.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                          >
                            <span className="truncate font-medium text-slate-900">
                              {proc.name}
                            </span>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                                <Clock className="h-3 w-3 text-slate-400" />
                                {formatDuration(proc.durationMinutes)}
                              </span>
                              <button
                                type="button"
                                disabled={busyId === garment.id}
                                onClick={() => handleRemoveProcedure(garment, proc.id)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                aria-label={`Remover ${proc.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-500">
                        Nenhum reparo cadastrado para esta peça ainda.
                      </p>
                    )}
                  </div>

                  {/* Adicionar novo reparo */}
                  <form
                    onSubmit={(e) => handleAddProcedure(e, garment)}
                    className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3"
                  >
                    <input
                      type="text"
                      required
                      value={procName}
                      onChange={(e) => setProcName(e.target.value)}
                      placeholder="Novo reparo (ex.: Barra, Cós...)"
                      className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                    />
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        required
                        min={5}
                        max={480}
                        step={5}
                        value={procMinutes}
                        onChange={(e) => setProcMinutes(e.target.value)}
                        className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                      <span className="text-xs font-semibold text-slate-500">min</span>
                    </div>
                    <button
                      type="submit"
                      disabled={busyId === garment.id || !procName.trim()}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar
                    </button>
                  </form>

                  {/* Cores e Tipos específicos desta peça */}
                  <GarmentAttributesEditor
                    garment={garment}
                    busy={busyId === garment.id}
                    onSaveGarment={handleSaveGarmentObject}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
