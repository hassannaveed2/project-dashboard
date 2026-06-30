import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function FeatureToggle({ label, description, defaultOn }: { label: string; description: string; defaultOn: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p className="text-xs text-slate-400 mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => setOn(v => !v)}
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors flex-shrink-0 ${on ? 'bg-indigo-600' : 'bg-slate-200'}`}
      >
        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${on ? 'translate-x-4' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}

export default function AdminSettingsPage() {
  const [siteName, setSiteName] = useState('KanbanFlow');
  const [saved, setSaved] = useState(false);

  return (
    <div className="p-6 max-w-2xl">
      <h2 className="text-lg font-semibold text-slate-800 mb-5">App Settings</h2>

      <form
        onSubmit={e => { e.preventDefault(); setSaved(true); setTimeout(() => setSaved(false), 2000); }}
        className="space-y-6"
      >
        {/* General */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="font-medium text-slate-700 border-b border-slate-100 pb-3">General</h3>
          <div className="space-y-1.5">
            <Label>Application Name</Label>
            <Input value={siteName} onChange={e => setSiteName(e.target.value)} />
            <p className="text-xs text-slate-400">Shown in the browser tab and login page.</p>
          </div>
        </div>

        {/* Feature flags */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="font-medium text-slate-700 border-b border-slate-100 pb-3">Feature Flags</h3>
          <FeatureToggle
            label="Allow public registration"
            description="Anyone can create an account without an invite."
            defaultOn={true}
          />
          <FeatureToggle
            label="Enable comments"
            description="Users can comment on tasks."
            defaultOn={true}
          />
          <FeatureToggle
            label="Enable file attachments"
            description="Allow cover images on tasks."
            defaultOn={false}
          />
        </div>

        {/* Danger zone */}
        <div className="rounded-2xl border border-red-100 bg-red-50/40 p-5 space-y-3">
          <h3 className="font-medium text-red-700">Danger Zone</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-700">Reset all data</p>
              <p className="text-xs text-slate-400">Permanently deletes all projects, tasks, and users except your account.</p>
            </div>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => confirm('Are you absolutely sure? This cannot be undone.')}
            >
              Reset
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">Save settings</Button>
          {saved && <span className="text-sm text-emerald-600 font-medium">✓ Saved</span>}
        </div>
      </form>
    </div>
  );
}
