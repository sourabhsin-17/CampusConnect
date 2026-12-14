import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { apiRequest } from '../../lib/api';

interface SettingItem {
  id: string;
  key: string;
  value: string;
  description?: string | null;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    apiRequest<SettingItem[]>('/api/admin/settings')
      .then(setSettings)
      .catch((err) =>
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : 'Unable to load platform settings.',
        })
      )
      .finally(() => setLoading(false));
  }, []);

  const updateValue = (key: string, value: string) => {
    setSettings((prev) => prev.map((s) => (s.key === key ? { ...s, value } : s)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await apiRequest<SettingItem[]>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          settings: settings.map((s) => ({
            key: s.key,
            value: s.value,
            description: s.description || undefined,
          })),
        }),
      });
      setSettings(updated);
      setFeedback({ type: 'success', message: 'Platform configuration updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Platform Settings" breadcrumb="Administration / Settings">
      <div className="max-w-2xl space-y-6">
        {feedback ? (
          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {loading ? (
          <div className="surface-card h-64 animate-pulse" />
        ) : (
          <form
            onSubmit={handleSave}
            className="surface-card p-6 space-y-5"
          >
            {settings.map((setting) => (
              <div key={setting.id}>
                <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {setting.key.replace(/_/g, ' ')}
                </label>
                {setting.description ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-2">
                    {setting.description}
                  </p>
                ) : null}
                <input
                  type="text"
                  value={setting.value}
                  onChange={(e) => updateValue(setting.key, e.target.value)}
                  className="raster-input w-full px-3.5 py-2 text-sm"
                />
              </div>
            ))}

            <div className="pt-4 border-t border-[var(--surface-rule-soft)] flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="raster-btn-primary px-5 py-2 text-sm disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Platform Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
