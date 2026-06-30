import { NavLink, Outlet } from 'react-router-dom';
import { BarChart2, Users, FolderKanban, Settings, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/admin/analytics', icon: BarChart2,   label: 'Analytics' },
  { to: '/admin/users',     icon: Users,        label: 'Users' },
  { to: '/admin/projects',  icon: FolderKanban, label: 'Projects' },
  { to: '/admin/settings',  icon: Settings,     label: 'Settings' },
];

export default function AdminLayout() {
  const user = useAuthStore(s => s.user);

  return (
    <div className="flex h-full flex-col">
      {/* Purple gradient header */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-indigo-200 uppercase tracking-wider">Admin Panel</p>
            <h1 className="text-xl font-bold text-white mt-0.5">Management Console</h1>
          </div>
          <div className="flex items-center gap-3">
            <NavLink
              to="/dashboard"
              className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/20 transition-colors"
            >
              <ArrowLeft size={14} /> Back to App
            </NavLink>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <span className="text-sm text-white/80">{user?.name}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left nav */}
        <aside className="w-52 flex-shrink-0 border-r border-slate-200 bg-white">
          <nav className="p-3 space-y-0.5">
            {NAV.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                  )
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-auto bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
