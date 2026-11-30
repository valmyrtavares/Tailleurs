import { CalendarDays } from 'lucide-react';
import { formatDuration } from '../utils/queueScheduler';
import TaskCard from './TaskCard';

export default function DaySection({ day, onSelectTask }) {
  const pct = Math.min(100, Math.round((day.totalMinutes / day.capacityMinutes) * 100));

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      {/* Cabeçalho do dia */}
      <div className="border-b border-slate-100 bg-slate-50/90 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              {day.label}
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>
              {formatDuration(day.totalMinutes)} / {formatDuration(day.capacityMinutes)}
            </span>
            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {day.tasks.length} {day.tasks.length === 1 ? 'card' : 'cards'}
            </span>
          </div>
        </div>

        {/* Barra de ocupação das 8 horas do dia */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              pct >= 90 ? 'bg-amber-500' : 'bg-slate-800'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Grade de cards do dia (2 colunas no celular, 3 colunas em telas maiores) */}
      <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 sm:gap-3 sm:p-4">
        {day.tasks.map((task) => (
          <TaskCard key={task.id} task={task} onSelect={onSelectTask} />
        ))}
      </div>
    </section>
  );
}
