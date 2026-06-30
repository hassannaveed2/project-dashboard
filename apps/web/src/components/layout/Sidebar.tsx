import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Settings, LogOut } from 'lucide-react';
import { useLogout } from '@/hooks/useAuth';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
];

export default function Sidebar() {
  const logout = useLogout();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  function handleLogout() {
    logout.mutate(undefined, { onSuccess: () => navigate('/login') });
  }

  return (
    <aside className="flex h-screen w-14 flex-col items-center justify-between bg-indigo-600 py-4 flex-shrink-0">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-lg font-bold text-white">
        K
      </div>

      <nav className="flex flex-col items-center gap-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            title={label}
            className={({ isActive }) =>
              cn(
                'flex h-10 w-10 items-center justify-center rounded-xl text-white/60 transition-colors hover:bg-white/10 hover:text-white',
                isActive && 'bg-white/20 text-white'
              )
            }
          >
            <Icon size={20} />
          </NavLink>
        ))}
        {user?.role === 'ADMIN' && (
          <NavLink
            to="/admin/analytics"
            title="Admin"
            className={({ isActive }) =>
              cn(
                'flex h-10 w-10 items-center justify-center rounded-xl text-white/60 transition-colors hover:bg-white/10 hover:text-white',
                isActive && 'bg-white/20 text-white'
              )
            }
          >
            <Settings size={20} />
          </NavLink>
        )}
      </nav>

      <div className="flex flex-col items-center gap-2">
        <button
          onClick={handleLogout}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white/60 hover:bg-red-400/30 hover:text-red-200"
          title="Logout"
        >
          <LogOut size={20} />
        </button>
      </div>
    </aside>
  );
}
