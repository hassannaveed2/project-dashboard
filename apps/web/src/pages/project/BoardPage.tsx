import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { ProjectWithColumns, Task } from '@repo/types';
import KanbanBoard from '@/components/board/KanbanBoard';
import TaskDetailModal from '@/components/board/TaskDetailModal';
import CreateTaskModal from '@/components/board/CreateTaskModal';

export default function BoardPage() {
  const { project } = useOutletContext<{ project: ProjectWithColumns }>();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createColumnId, setCreateColumnId] = useState<string | null>(null);

  return (
    <>
      <KanbanBoard
        project={project}
        onTaskClick={setSelectedTask}
        onAddTask={setCreateColumnId}
      />
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          projectId={project.id}
          onClose={() => setSelectedTask(null)}
        />
      )}
      {createColumnId && (
        <CreateTaskModal
          columnId={createColumnId}
          projectId={project.id}
          onClose={() => setCreateColumnId(null)}
        />
      )}
    </>
  );
}
