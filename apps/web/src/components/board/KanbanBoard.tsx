import { useState } from 'react';
import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import type { ProjectWithColumns, Task } from '@repo/types';
import KanbanColumn from './KanbanColumn';
import TaskCard from './TaskCard';
import { useMoveTask } from '@/hooks/useTasks';

interface Props {
  project: ProjectWithColumns;
  onTaskClick: (task: Task) => void;
  onAddTask: (columnId: string) => void;
}

export default function KanbanBoard({ project, onTaskClick, onAddTask }: Props) {
  const moveTask = useMoveTask(project.id);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);
    if (!over || active.id === over.id) return;

    let targetColumnId: string | null = null;
    let targetOrder = 0;

    for (const col of project.columns) {
      const idx = col.tasks.findIndex((t) => t.id === over.id);
      if (idx !== -1) {
        targetColumnId = col.id;
        targetOrder = idx;
        break;
      }
      if (col.id === over.id) {
        targetColumnId = col.id;
        targetOrder = col.tasks.length;
        break;
      }
    }

    if (!targetColumnId) return;
    moveTask.mutate({ taskId: String(active.id), columnId: targetColumnId, order: targetOrder });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragEnd={handleDragEnd}
      onDragStart={(e) => {
        const task = project.columns.flatMap((c) => c.tasks).find((t) => t.id === e.active.id);
        if (task) setActiveTask(task);
      }}
    >
      <div className="flex h-full gap-4 overflow-x-auto p-6">
        {project.columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask && <TaskCard task={activeTask} onClick={() => {}} />}
      </DragOverlay>
    </DndContext>
  );
}
