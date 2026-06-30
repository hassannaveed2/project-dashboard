import { useOutletContext } from 'react-router-dom';
import type { ProjectWithColumns } from '@repo/types';
import { CheckCircle2, Circle } from 'lucide-react';

const BAR_COLORS = ['bg-blue-500', 'bg-violet-500', 'bg-amber-500', 'bg-emerald-500'];

export default function ProgressPage() {
  const { project } = useOutletContext<{ project: ProjectWithColumns }>();

  const totalTasks = project.columns.reduce((sum, c) => sum + c.tasks.length, 0);
  const completedTasks = project.columns.reduce(
    (sum, c) => sum + c.tasks.filter((t) => t.status === 'COMPLETE').length,
    0
  );
  const overallPct = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return (
    <div className="h-full overflow-auto p-6">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Overall Progress</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {completedTasks} of {totalTasks} tasks complete
            </p>
          </div>
          <span className="text-3xl font-bold text-indigo-600">{overallPct}%</span>
        </div>
        <div className="h-3 w-full rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-500"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {project.columns.map((col, idx) => {
          const done = col.tasks.filter((t) => t.status === 'COMPLETE').length;
          const total = col.tasks.length;
          const pct = total === 0 ? 0 : Math.round((done / total) * 100);
          const barColor = BAR_COLORS[idx % BAR_COLORS.length];

          return (
            <div key={col.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-semibold text-slate-700">{col.title}</h3>
              <div className="mb-3 flex items-end justify-between">
                <span className="text-3xl font-bold text-slate-800">{pct}%</span>
                <span className="text-sm text-slate-400">
                  {done}/{total}
                </span>
              </div>
              <div className="mb-4 h-2 w-full rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="space-y-1.5">
                {col.tasks.slice(0, 4).map((t) => (
                  <div key={t.id} className="flex items-center gap-2 text-xs text-slate-500">
                    {t.status === 'COMPLETE' ? (
                      <CheckCircle2 size={12} className="flex-shrink-0 text-emerald-500" />
                    ) : (
                      <Circle size={12} className="flex-shrink-0 text-slate-300" />
                    )}
                    <span className="truncate">{t.title}</span>
                  </div>
                ))}
                {col.tasks.length > 4 && (
                  <p className="pl-4 text-xs text-slate-400">+{col.tasks.length - 4} more</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
