import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminProjects, useAdminDeleteProject } from '@/hooks/useAdmin';
import { Trash2, ExternalLink } from 'lucide-react';

export default function AdminProjectsPage() {
  const { data: projects = [], isLoading } = useAdminProjects();
  const deleteProject = useAdminDeleteProject();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.owner.name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">All Projects</h2>
          <p className="text-sm text-slate-500">{projects.length} total</p>
        </div>
        <input
          type="search"
          placeholder="Search projects…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 w-56"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="py-3 pl-5 text-left font-medium text-slate-500">Project</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Owner</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Members</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Columns</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Created</th>
              <th className="px-4 py-3 pr-5 text-right font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(project => (
              <tr key={project.id} className="hover:bg-slate-50/40">
                <td className="py-3 pl-5">
                  <p className="font-medium text-slate-800">{project.name}</p>
                  {project.description && (
                    <p className="text-xs text-slate-400 truncate max-w-xs">{project.description}</p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-600 flex-shrink-0">
                      {project.owner.name[0].toUpperCase()}
                    </div>
                    <span className="text-slate-600">{project.owner.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-500">{project._count.members}</td>
                <td className="px-4 py-3 text-slate-500">{project._count.columns}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(project.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
                <td className="px-4 py-3 pr-5">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => navigate(`/projects/${project.id}/board`)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      title="Open project"
                    >
                      <ExternalLink size={14} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${project.name}"? This cannot be undone.`)) {
                          deleteProject.mutate(project.id);
                        }
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                      title="Delete project"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
