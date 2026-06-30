import { NavLink, useParams } from 'react-router-dom';
import { LayoutGrid, List, Calendar, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

const views = [
  { label: 'Board', icon: LayoutGrid, path: 'board' },
  { label: 'List', icon: List, path: 'list' },
  { label: 'Calendar', icon: Calendar, path: 'calendar' },
  { label: 'Progress', icon: TrendingUp, path: 'progress' },
];

interface Props {
  projectName: string;
}

export default function ProjectTopBar({ projectName }: Props) {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="flex items-center gap-6 border-b border-slate-200 bg-white px-6 py-3 flex-shrink-0">
      <h1 className="max-w-xs truncate text-xl font-semibold text-slate-800">{projectName}</h1>
      <nav className="ml-4 flex items-center gap-1">
        {views.map(({ label, icon: Icon, path }) => (
          <NavLink
            key={path}
            to={`/projects/${id}/${path}`}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              )
            }
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
