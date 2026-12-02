import { useEffect, useMemo, useRef } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';

const MAX_IMAGES = 3;

export default function TaskImagePicker({ files, onChange }) {
  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  function handleFilesSelected(event) {
    const incoming = Array.from(event.target.files || []).filter((f) =>
      f.type?.startsWith('image/')
    );
    if (incoming.length === 0) return;

    const remainingSlots = Math.max(0, MAX_IMAGES - files.length);
    const nextFiles = [...files, ...incoming.slice(0, remainingSlots)];
    onChange(nextFiles);
    event.target.value = '';
  }

  function handleRemove(index) {
    onChange(files.filter((_, i) => i !== index));
  }

  const canAddMore = files.length < MAX_IMAGES;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Camera className="h-3.5 w-3.5" />
          5. Fotos da peça (opcional)
        </span>
        <span className="font-mono text-[11px] font-medium text-slate-500">
          {files.length}/{MAX_IMAGES}
        </span>
      </div>

      {/* Inputs ocultos (câmera traseira no celular e galeria) */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFilesSelected}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />

      {canAddMore && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
          >
            <Camera className="h-4 w-4 text-slate-500" />
            Tirar foto
          </button>
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
          >
            <ImagePlus className="h-4 w-4 text-slate-500" />
            Galeria
          </button>
        </div>
      )}

      {previews.length > 0 && (
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {previews.map((item, idx) => (
            <div
              key={item.url}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
            >
              <img
                src={item.url}
                alt={`Foto ${idx + 1}`}
                className="h-24 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-sm hover:bg-red-600"
                aria-label={`Remover foto ${idx + 1}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
