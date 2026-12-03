import { useState } from 'react';
import { ShieldCheck, ArrowLeft, Lock } from 'lucide-react';
import AdminGate from './AdminGate';
import AdminGarmentsTab from './AdminGarmentsTab';

const ADMIN_SESSION_KEY = 'tailleurs_admin_unlocked';

export default function AdminPage({ garmentTypes, onBack }) {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true'
  );

  function handleUnlock() {
    sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    setUnlocked(true);
  }

  function handleLock() {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setUnlocked(false);
  }

  if (!unlocked) {
    return <AdminGate onUnlock={handleUnlock} onBack={onBack} />;
  }

  return (
    <div className="min-h-dvh bg-slate-100 pb-12">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-3.5 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <h1 className="text-base font-bold leading-tight text-slate-900">
                  Administração da Loja
                </h1>
                <p className="text-[11px] font-medium text-slate-500">
                  Configure peças, reparos com tempo, cores e tipos ({garmentTypes.length} peças)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Fila
              </button>
              <button
                type="button"
                onClick={handleLock}
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                title="Bloquear painel admin"
              >
                <Lock className="h-3.5 w-3.5" />
                Bloquear
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-3.5 pt-4 sm:px-5">
        <AdminGarmentsTab garmentTypes={garmentTypes} />
      </main>
    </div>
  );
}
