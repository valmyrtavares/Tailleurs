import { useEffect, useMemo, useState } from 'react';
import { Scissors, Cloud, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react';
import { STATUS_CONFIG, TASK_STATUS_ORDER } from './constants/workflow';
import { scheduleTasksByDay } from './utils/queueScheduler';
import {
  CURRENT_SITE_ID,
  isFirebaseConfigured,
  subscribeToProcedures,
  subscribeToTasks,
  updateTaskInFirebase,
} from './services/firebase';
import DaySection from './components/DaySection';
import TaskDetailModal from './components/TaskDetailModal';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [procedures, setProcedures] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [syncState, setSyncState] = useState(
    isFirebaseConfigured ? 'connecting' : 'error'
  );
  const [syncError, setSyncError] = useState(
    isFirebaseConfigured
      ? null
      : 'Variáveis VITE_FIREBASE_* não configuradas no ambiente.'
  );

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;

    const unsubTasks = subscribeToTasks(
      (remoteTasks) => {
        setTasks(remoteTasks);
        setSyncState('online');
        setSyncError(null);
      },
      (err) => {
        setSyncState('error');
        setSyncError(
          err?.code === 'permission-denied'
            ? `Permissão negada no Firestore para sites/${CURRENT_SITE_ID}/tasks. Verifique as regras de segurança do Firebase.`
            : 'Não foi possível conectar ao Firebase Firestore.'
        );
      }
    );

    const unsubProcedures = subscribeToProcedures(
      (remoteProcedures) => setProcedures(remoteProcedures),
      () => {}
    );

    return () => {
      unsubTasks();
      unsubProcedures();
    };
  }, []);

  // Distribui toda a fila nos dias (8h/dia) antes de aplicar filtros de visualização
  const allScheduledDays = useMemo(() => scheduleTasksByDay(tasks), [tasks]);

  const visibleDays = useMemo(() => {
    if (statusFilter === 'all') return allScheduledDays;
    return allScheduledDays
      .map((day) => ({
        ...day,
        tasks: day.tasks.filter((t) => t.status === statusFilter),
      }))
      .filter((day) => day.tasks.length > 0);
  }, [allScheduledDays, statusFilter]);

  const selectedTask = useMemo(() => {
    if (!selectedTaskId) return null;
    for (const day of allScheduledDays) {
      const found = day.tasks.find((t) => t.id === selectedTaskId);
      if (found) return found;
    }
    return null;
  }, [allScheduledDays, selectedTaskId]);

  const statusCounts = useMemo(() => {
    const counts = { all: tasks.length };
    for (const key of TASK_STATUS_ORDER) counts[key] = 0;
    for (const t of tasks) {
      if (counts[t.status] !== undefined) counts[t.status] += 1;
    }
    return counts;
  }, [tasks]);

  async function handleUpdateStatus(taskId, newStatus) {
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === newStatus) return;

    const updatedTimestamps = {
      ...(current.timestamps || {}),
      [newStatus]: new Date().toISOString(),
    };

    try {
      await updateTaskInFirebase(taskId, {
        status: newStatus,
        timestamps: updatedTimestamps,
      });
    } catch (err) {
      console.error('[Tailleurs] Falha ao atualizar status no Firebase:', err);
      setSyncError('Erro ao salvar alteração de status no Firebase.');
    }
  }

  async function handleUpdateNotes(taskId, newNotes) {
    try {
      await updateTaskInFirebase(taskId, { notes: newNotes });
    } catch (err) {
      console.error('[Tailleurs] Falha ao salvar anotações no Firebase:', err);
      setSyncError('Erro ao salvar anotações no Firebase.');
    }
  }

  return (
    <div className="min-h-dvh bg-slate-100 pb-10">
      {/* Cabeçalho fixo mobile-first */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-3.5 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
                <Scissors className="h-4.5 w-4.5" />
              </div>
              <div>
                <h1 className="text-base font-bold leading-tight tracking-tight text-slate-900">
                  Tailleurs
                </h1>
                <p className="text-[11px] font-medium text-slate-500">
                  Fila de ajustes · 8h/dia
                  {procedures.length > 0 ? ` · ${procedures.length} proc.` : ''}
                </p>
              </div>
            </div>

            {/* Indicador de conexão Firebase */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                syncState === 'online'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : syncState === 'connecting'
                  ? 'border-slate-200 bg-slate-50 text-slate-600'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
              title={`Firestore: sites/${CURRENT_SITE_ID}`}
            >
              {syncState === 'online' ? (
                <>
                  <Cloud className="h-3.5 w-3.5" />
                  <span>Firebase</span>
                </>
              ) : syncState === 'connecting' ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Conectando</span>
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5" />
                  <span>Desconectado</span>
                </>
              )}
            </div>
          </div>

          {/* Filtros rápidos por status */}
          <div className="-mx-3.5 mt-3 flex gap-1.5 overflow-x-auto px-3.5 pb-0.5 sm:mx-0 sm:px-0">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                statusFilter === 'all'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Todos ({statusCounts.all})
            </button>

            {TASK_STATUS_ORDER.map((statusKey) => {
              const cfg = STATUS_CONFIG[statusKey];
              const active = statusFilter === statusKey;
              return (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setStatusFilter(statusKey)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active ? cfg.buttonActive : cfg.buttonIdle
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${active ? 'bg-white' : cfg.dot}`}
                  />
                  {cfg.shortLabel} ({statusCounts[statusKey]})
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="mx-auto max-w-3xl space-y-4 px-3.5 pt-4 sm:px-5">
        {syncError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{syncError}</span>
          </div>
        )}

        {syncState === 'connecting' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-600">
              Carregando fila do Firebase...
            </p>
          </div>
        ) : visibleDays.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {tasks.length === 0
                ? 'Nenhuma tarefa cadastrada no Firebase ainda.'
                : 'Nenhum card encontrado para este filtro.'}
            </p>
            {tasks.length === 0 ? (
              <p className="mt-1.5 text-xs text-slate-500">
                Execute <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">npm run seed:firebase</code> para enviar os dados iniciais ao Firestore.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="mt-3 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Mostrar todos
              </button>
            )}
          </div>
        ) : (
          visibleDays.map((day) => (
            <DaySection
              key={day.dateKey}
              day={day}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
            />
          ))
        )}
      </main>

      {/* Popup de detalhes da tarefa */}
      <TaskDetailModal
        task={selectedTask}
        onClose={() => setSelectedTaskId(null)}
        onUpdateStatus={handleUpdateStatus}
        onUpdateNotes={handleUpdateNotes}
      />
    </div>
  );
}
