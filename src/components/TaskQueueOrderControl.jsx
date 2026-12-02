import { useEffect, useState } from 'react';
import { ArrowUp, ArrowDown, ListOrdered } from 'lucide-react';

export default function TaskQueueOrderControl({
  task,
  totalTasks,
  onMoveToPosition,
}) {
  const currentPos = task?.queuePosition || 1;
  const [targetPos, setTargetPos] = useState(String(currentPos));
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    setTargetPos(String(currentPos));
  }, [task?.id, currentPos]);

  async function applyPosition(posNumber) {
    const clamped = Math.max(1, Math.min(totalTasks, posNumber));
    if (clamped === currentPos || moving) return;
    setMoving(true);
    try {
      await onMoveToPosition(task.id, clamped);
    } finally {
      setMoving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const parsed = parseInt(targetPos, 10);
    if (Number.isNaN(parsed)) return;
    applyPosition(parsed);
  }

  const parsedTarget = parseInt(targetPos, 10);
  const canApplyDirect =
    !Number.isNaN(parsedTarget) &&
    parsedTarget >= 1 &&
    parsedTarget <= totalTasks &&
    parsedTarget !== currentPos;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <ListOrdered className="h-3.5 w-3.5" />
          Posição na fila
        </span>
        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
          #{currentPos} de {totalTasks}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={moving || currentPos <= 1}
          onClick={() => applyPosition(currentPos - 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-40"
        >
          <ArrowUp className="h-3.5 w-3.5" />
          Subir
        </button>

        <button
          type="button"
          disabled={moving || currentPos >= totalTasks}
          onClick={() => applyPosition(currentPos + 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-40"
        >
          <ArrowDown className="h-3.5 w-3.5" />
          Descer
        </button>

        <form onSubmit={handleSubmit} className="ml-auto flex items-center gap-1.5">
          <label htmlFor="target-queue-pos" className="text-xs font-medium text-slate-600">
            Ir para #
          </label>
          <input
            id="target-queue-pos"
            type="number"
            min={1}
            max={totalTasks}
            value={targetPos}
            onChange={(e) => setTargetPos(e.target.value)}
            className="w-16 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-center font-mono text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={moving || !canApplyDirect}
            className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
          >
            Mover
          </button>
        </form>
      </div>
    </div>
  );
}
