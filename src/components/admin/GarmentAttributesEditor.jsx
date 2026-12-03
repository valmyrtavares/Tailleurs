import { useState } from 'react';
import { Palette, Tag, Plus, X } from 'lucide-react';
import { slugifyId } from '../../services/adminFirebase';

/**
 * Editor de Cores e Tipos específicos de uma peça dentro do /admin.
 * Fica logo abaixo do campo de adicionar reparos da peça.
 */
export default function GarmentAttributesEditor({
  garment,
  busy,
  onSaveGarment,
}) {
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#1e3a8a');
  const [subtypeName, setSubtypeName] = useState('');

  const colors = Array.isArray(garment.colors) ? garment.colors : [];
  const subtypes = Array.isArray(garment.subtypes) ? garment.subtypes : [];

  async function handleAddColor(e) {
    e.preventDefault();
    const clean = colorName.trim();
    if (!clean || busy) return;
    if (colors.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      setColorName('');
      return;
    }
    const nextColor = {
      id: `${slugifyId(clean)}-${Date.now().toString(36).slice(-3)}`,
      name: clean,
      hex: colorHex,
    };
    await onSaveGarment({ ...garment, colors: [...colors, nextColor] });
    setColorName('');
  }

  async function handleRemoveColor(colorId) {
    if (busy) return;
    await onSaveGarment({
      ...garment,
      colors: colors.filter((c) => c.id !== colorId),
    });
  }

  async function handleAddSubtype(e) {
    e.preventDefault();
    const clean = subtypeName.trim();
    if (!clean || busy) return;
    if (subtypes.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setSubtypeName('');
      return;
    }
    const nextSubtype = {
      id: `${slugifyId(clean)}-${Date.now().toString(36).slice(-3)}`,
      name: clean,
    };
    await onSaveGarment({ ...garment, subtypes: [...subtypes, nextSubtype] });
    setSubtypeName('');
  }

  async function handleRemoveSubtype(subtypeId) {
    if (busy) return;
    await onSaveGarment({
      ...garment,
      subtypes: subtypes.filter((s) => s.id !== subtypeId),
    });
  }

  return (
    <div className="space-y-4 border-t border-slate-200/80 pt-3.5">
      {/* Cores específicas desta peça */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <Palette className="h-3.5 w-3.5" />
          Cores de {garment.name} ({colors.length})
        </p>

        {colors.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {colors.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1 pl-2.5 pr-1.5 text-xs font-semibold text-slate-800"
              >
                <span
                  className="h-3 w-3 rounded-full border border-slate-300"
                  style={{ backgroundColor: c.hex || '#334155' }}
                />
                <span>{c.name}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRemoveColor(c.id)}
                  className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-red-100 hover:text-red-600"
                  aria-label={`Remover cor ${c.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <form onSubmit={handleAddColor} className="flex items-center gap-2">
          <input
            type="color"
            value={colorHex}
            onChange={(e) => setColorHex(e.target.value)}
            aria-label="Cor visual"
            className="h-9 w-11 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
          />
          <input
            type="text"
            value={colorName}
            onChange={(e) => setColorName(e.target.value)}
            placeholder="Nova cor (ex.: Azul petróleo, Preto...)"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !colorName.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Cor
          </button>
        </form>
      </div>

      {/* Tipos específicos desta peça */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <Tag className="h-3.5 w-3.5" />
          Tipos de {garment.name} ({subtypes.length})
        </p>

        {subtypes.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {subtypes.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1 pl-3 pr-1.5 text-xs font-semibold text-slate-800"
              >
                <span>{s.name}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRemoveSubtype(s.id)}
                  className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-red-100 hover:text-red-600"
                  aria-label={`Remover tipo ${s.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <form onSubmit={handleAddSubtype} className="flex items-center gap-2">
          <input
            type="text"
            value={subtypeName}
            onChange={(e) => setSubtypeName(e.target.value)}
            placeholder="Novo tipo (ex.: Chanel, Sem botões, Estampada...)"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !subtypeName.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Tipo
          </button>
        </form>
      </div>
    </div>
  );
}
