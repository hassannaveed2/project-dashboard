import { useAdminStats } from '@/hooks/useAdmin';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Users, FolderKanban, CheckSquare, TrendingUp } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: '#94a3b8',
  STARTED:     '#60a5fa',
  ONGOING:     '#a78bfa',
  IN_PROGRESS: '#fbbf24',
  COMPLETE:    '#34d399',
};

const PRIORITY_COLORS: Record<string, string> = {
  P1: '#f87171',
  P2: '#fb923c',
  P3: '#60a5fa',
};

export default function AdminAnalyticsPage() {
  const { data: stats, isLoading } = useAdminStats();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!stats) return null;

  const kpis = [
    { label: 'Total Users',    value: stats.totalUsers,    icon: Users,        color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Total Projects', value: stats.totalProjects, icon: FolderKanban, color: 'bg-violet-50 text-violet-600' },
    { label: 'Total Tasks',    value: stats.totalTasks,    icon: CheckSquare,  color: 'bg-amber-50 text-amber-600' },
    { label: 'Completion',     value: `${stats.completionRate}%`, icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
              <Icon size={20} />
            </div>
            <p className="text-2xl font-bold text-slate-800">{value}</p>
            <p className="mt-0.5 text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tasks by status — bar chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-slate-700">Tasks by Status</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.tasksByStatus} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="status" tick={{ fontSize: 11 }} tickFormatter={s => s.replace(/_/g, ' ')} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip formatter={(v, n) => [v, String(n).replace(/_/g, ' ')]} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {stats.tasksByStatus.map(entry => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Tasks by priority — pie chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-slate-700">Tasks by Priority</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={stats.tasksByPriority}
                dataKey="count"
                nameKey="priority"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ priority, percent }: { priority: string; percent: number }) =>
                  `${priority} ${(percent * 100).toFixed(0)}%`
                }
              >
                {stats.tasksByPriority.map(entry => (
                  <Cell key={entry.priority} fill={PRIORITY_COLORS[entry.priority] ?? '#6366f1'} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent projects */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-700">Recent Projects</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="py-2.5 pl-5 text-left font-medium text-slate-500">Name</th>
              <th className="px-4 py-2.5 text-left font-medium text-slate-500">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {stats.recentProjects.map(p => (
              <tr key={p.id} className="hover:bg-slate-50/60">
                <td className="py-3 pl-5 font-medium text-slate-700">{p.name}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
