import { Shirt, Clock, X, Plus, Pencil, Trash2 } from 'lucide-react';
import { formatDuration } from '../utils/queueScheduler';
import {
  createEmptyGarmentItem,
  formatGarmentLabel,
} from '../utils/taskItems';

/**
 * Construtor accordion de múltiplas peças para uma mesma tarefa.
 * Cada peça usa suas próprias cores, tipos (escolha única) e reparos (múltiplos balões).
 * Ao adicionar nova peça, as anteriores recolhem exibindo nome + tipo + cor e botão "Editar".
 */
export default function GarmentItemsBuilder({
  items,
  activeIndex,
  garmentTypes,
  onChangeItems,
  onChangeActiveIndex,
  onErrorClear,
}) {
  const totalMinutes = items.reduce(
    (acc, item) =>
      acc +
      (item.procedures || []).reduce(
        (sum, p) => sum + (Number(p.durationMinutes) || 0),
        0
      ),
    0
  );

  function updateItem(index, updater) {
    onChangeItems(
      items.map((item, idx) => (idx === index ? updater(item) : item))
    );
    onErrorClear?.();
  }

  function handleGarmentChange(index, garmentId) {
    const found = garmentTypes.find((g) => g.id === garmentId);
    updateItem(index, (item) => ({
      ...item,
      garmentTypeId: garmentId,
      garmentTypeName: found?.name || '',
      subtypeName: '',
      colorName: '',
      colorHex: '',
      procedures: [],
      durationMinutes: 0,
    }));
  }

  function handleSubtypeChange(index, subtypeName) {
    updateItem(index, (item) => ({
      ...item,
      subtypeName: subtypeName || '',
    }));
  }

  function handleColorChange(index, colorName, garment) {
    const found = (garment?.colors || []).find((c) => c.name === colorName);
    updateItem(index, (item) => ({
      ...item,
      colorName: found?.name || '',
      colorHex: found?.hex || '',
    }));
  }

  function handleAddProcedure(index, procedureId) {
    if (!procedureId) return;
    const item = items[index];
    const garment = garmentTypes.find((g) => g.id === item.garmentTypeId);
    const proc = (garment?.procedures || []).find((p) => p.id === procedureId);
    if (!proc || (item.procedures || []).some((p) => p.id === proc.id)) return;

    updateItem(index, (curr) => {
      const nextProcs = [...(curr.procedures || []), proc];
      return {
        ...curr,
        procedures: nextProcs,
        durationMinutes: nextProcs.reduce(
          (sum, p) => sum + (Number(p.durationMinutes) || 0),
          0
        ),
      };
    });
  }

  function handleRemoveProcedure(index, procedureId) {
    updateItem(index, (curr) => {
      const nextProcs = (curr.procedures || []).filter((p) => p.id !== procedureId);
      return {
        ...curr,
        procedures: nextProcs,
        durationMinutes: nextProcs.reduce(
          (sum, p) => sum + (Number(p.durationMinutes) || 0),
          0
        ),
      };
    });
  }

  function handleAddPiece() {
    const nextItem = createEmptyGarmentItem();
    const nextItems = [...items, nextItem];
    onChangeItems(nextItems);
    onChangeActiveIndex(nextItems.length - 1);
    onErrorClear?.();
  }

  function handleRemovePiece(index) {
    if (items.length <= 1) return;
    const nextItems = items.filter((_, idx) => idx !== index);
    onChangeItems(nextItems);
    if (activeIndex === index) {
      onChangeActiveIndex(Math.max(0, index - 1));
    } else if (activeIndex > index) {
      onChangeActiveIndex(activeIndex - 1);
    }
    onErrorClear?.();
  }

  const activeItem = items[activeIndex];
  const canAddAnother = Boolean(
    activeItem?.garmentTypeId && (activeItem?.procedures || []).length > 0
  );

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Shirt className="h-3.5 w-3.5" />
          Peças e procedimentos ({items.length})
        </span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
          <Clock className="h-3.5 w-3.5" />
          Total: {formatDuration(totalMinutes)}
        </span>
      </div>

      {items.map((item, idx) => {
        const isOpen = idx === activeIndex;
        const garment = garmentTypes.find((g) => g.id === item.garmentTypeId) || null;
        const garmentColors = Array.isArray(garment?.colors) ? garment.colors : [];
        const garmentSubtypes = Array.isArray(garment?.subtypes) ? garment.subtypes : [];
        const chosenIds = new Set((item.procedures || []).map((p) => p.id));
        const availableProcedures = (garment?.procedures || []).filter(
          (p) => !chosenIds.has(p.id)
        );
        const itemMinutes = (item.procedures || []).reduce(
          (sum, p) => sum + (Number(p.durationMinutes) || 0),
          0
        );

        // Peça recolhida: mostra nome + tipo + cor (ex.: Paletó Chanel Azul petróleo) + Editar
        if (!isOpen) {
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="shrink-0 rounded-md bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                    Peça {idx + 1}
                  </span>
                  {item.colorHex && (
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-slate-300"
                      style={{ backgroundColor: item.colorHex }}
                    />
                  )}
                  <p className="truncate text-sm font-bold text-slate-900">
                    {item.garmentTypeId ? formatGarmentLabel(item) : 'Peça não selecionada'}
                  </p>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  {(item.procedures || []).length}{' '}
                  {(item.procedures || []).length === 1 ? 'reparo' : 'reparos'} ·{' '}
                  {formatDuration(itemMinutes)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeActiveIndex(idx)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <Pencil className="h-3 w-3" />
                  Editar
                </button>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemovePiece(idx)}
                    className="rounded-xl border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                    aria-label={`Remover peça ${idx + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        }

        // Peça aberta para edição
        return (
          <div
            key={item.id}
            className="rounded-2xl border-2 border-slate-900/15 bg-slate-50/90 p-3.5 shadow-2xs"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                Peça {idx + 1}
              </span>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemovePiece(idx)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover peça
                </button>
              )}
            </div>

            {/* 1. Select da Peça */}
            <select
              value={item.garmentTypeId}
              onChange={(e) => handleGarmentChange(idx, e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="">Selecione a peça...</option>
              {garmentTypes.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>

            {garment && (
              <div className="mt-2.5 space-y-2.5">
                {/* 2. Tipo (único) e Cor (única) específicos desta peça */}
                {(garmentSubtypes.length > 0 || garmentColors.length > 0) && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {garmentSubtypes.length > 0 && (
                      <select
                        aria-label={`Tipo de ${garment.name}`}
                        value={item.subtypeName || ''}
                        onChange={(e) => handleSubtypeChange(idx, e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="">Tipo (opcional)...</option>
                        {garmentSubtypes.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {garmentColors.length > 0 && (
                      <select
                        aria-label={`Cor de ${garment.name}`}
                        value={item.colorName || ''}
                        onChange={(e) => handleColorChange(idx, e.target.value, garment)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="">Cor (opcional)...</option>
                        {garmentColors.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* 3. Resumo da peça montada + Select de Reparos */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5">
                    {item.colorHex ? (
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                        style={{ backgroundColor: item.colorHex }}
                      />
                    ) : (
                      <Shirt className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {formatGarmentLabel(item)}
                    </span>
                  </div>

                  <select
                    aria-label={`Selecionar reparo da peça ${idx + 1}`}
                    value=""
                    onChange={(e) => handleAddProcedure(idx, e.target.value)}
                    disabled={availableProcedures.length === 0}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="">
                      {availableProcedures.length > 0
                        ? '+ Adicionar reparo...'
                        : 'Todos adicionados'}
                    </option>
                    {availableProcedures.map((proc) => (
                      <option key={proc.id} value={proc.id}>
                        {proc.name} ({formatDuration(proc.durationMinutes)})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Balões dos reparos */}
                {(item.procedures || []).length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {item.procedures.map((proc) => (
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
                          onClick={() => handleRemoveProcedure(idx, proc.id)}
                          className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-red-100 hover:text-red-600"
                          aria-label={`Remover ${proc.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Selecione um ou mais reparos para esta peça.
                  </p>
                )}

                <div className="flex justify-end text-[11px] font-semibold text-slate-600">
                  Subtotal da peça: {formatDuration(itemMinutes)}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Botão para adicionar mais uma peça (fecha a anterior automaticamente) */}
      <button
        type="button"
        onClick={handleAddPiece}
        disabled={!canAddAnother}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-400 bg-white py-2.5 text-xs font-bold text-slate-800 transition hover:border-slate-900 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
      >
        <Plus className="h-4 w-4" />
        Adicionar mais uma peça
      </button>
    </div>
  );
}
