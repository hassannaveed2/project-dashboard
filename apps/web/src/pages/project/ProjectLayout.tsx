import { Outlet, useParams } from 'react-router-dom';
import ProjectTopBar from '@/components/layout/ProjectTopBar';
import { useProject } from '@/hooks/useProjects';

export default function ProjectLayout() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading } = useProject(id!);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }
  if (!project) return <div className="p-8 text-slate-500">Project not found.</div>;

  return (
    <div className="flex h-full flex-col">
      <ProjectTopBar projectName={project.name} />
      <div className="flex-1 overflow-hidden">
        <Outlet context={{ project }} />
      </div>
    </div>
  );
}
