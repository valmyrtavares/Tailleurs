import { useState } from 'react';
import { Image as ImageIcon, X, ZoomIn } from 'lucide-react';

export default function TaskImageGallery({ images = [] }) {
  const [lightboxUrl, setLightboxUrl] = useState(null);

  return (
    <div>
      <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <ImageIcon className="h-3.5 w-3.5" />
        Imagens de referência ({images.length})
      </p>

      {images.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {images.map((img, idx) => (
            <button
              key={img.url || idx}
              type="button"
              onClick={() => setLightboxUrl(img.url)}
              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <img
                src={img.url}
                alt={`Referência ${idx + 1}`}
                className="h-24 w-full object-cover transition duration-150 group-hover:scale-105"
              />
              <span className="absolute right-1 bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white">
                <ZoomIn className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-4 text-center">
          <ImageIcon className="h-5 w-5 text-slate-400" />
          <p className="mt-1 text-xs font-medium text-slate-600">
            Nenhuma foto anexada a esta peça
          </p>
        </div>
      )}

      {/* Visualização ampliada */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            aria-label="Fechar foto ampliada"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Foto ampliada"
            className="max-h-[85dvh] max-w-full rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
