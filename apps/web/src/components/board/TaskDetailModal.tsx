import type { Task } from '@repo/types';

interface Props { task: Task; projectId: string; onClose: () => void; }
export default function TaskDetailModal({ onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="rounded-xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-slate-500">Task detail coming soon…</p>
        <button onClick={onClose} className="mt-4 text-sm text-indigo-600">Close</button>
      </div>
    </div>
  );
}
