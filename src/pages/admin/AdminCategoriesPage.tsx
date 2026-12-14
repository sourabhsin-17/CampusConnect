import { Edit2, PlusCircle, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { Modal } from '../../components/ui/Modal';
import { apiRequest } from '../../lib/api';
import type { EventCategory } from '../../types';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<EventCategory[]>('/api/categories');
      setCategories(data);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load categories.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (cat: EventCategory) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await apiRequest(`/api/categories/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name, description }),
        });
        setFeedback({ type: 'success', message: 'Category updated.' });
      } else {
        await apiRequest('/api/categories', {
          method: 'POST',
          body: JSON.stringify({ name, description }),
        });
        setFeedback({ type: 'success', message: 'Category created.' });
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save category.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: EventCategory) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/categories/${cat.id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: `Deleted category "${cat.name}".` });
      await loadCategories();
    } catch (err) {
      setConfirmDeleteId(null);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete category.',
      });
    }
  };

  return (
    <DashboardLayout
      title="Event Categories"
      breadcrumb="Administration / Categories"
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="raster-btn-primary px-4 py-2 text-sm"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      }
    >
      <div className="space-y-6">
        {feedback ? (
          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <div className="surface-card overflow-hidden">
          {loading ? (
            <div className="h-48 animate-pulse" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--surface-rule)] bg-[#e1e7f0] dark:bg-[#14171d] text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 text-right">Events</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-rule-soft)] text-sm">
                  {categories.map((cat) => (
                    <tr
                      key={cat.id}
                      className="hover:bg-[#e5eaf3] dark:hover:bg-[#232936] step-transition"
                    >
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {cat.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-md">
                        {cat.description || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {cat.totalEventCount ?? 0} total
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0047ff] dark:text-[#dff044] hover:underline"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === cat.id ? (
                          <span className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(cat)}
                              className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cat.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Event Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="raster-input w-full px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="raster-input w-full px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="raster-btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="raster-btn-primary px-4 py-2 text-sm disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
