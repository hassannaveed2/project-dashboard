interface Props { columnId: string; projectId: string; onClose: () => void; }
export default function CreateTaskModal({ onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="rounded-xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-slate-500">Create task coming soon…</p>
        <button onClick={onClose} className="mt-4 text-sm text-indigo-600">Close</button>
      </div>
    </div>
  );
}
