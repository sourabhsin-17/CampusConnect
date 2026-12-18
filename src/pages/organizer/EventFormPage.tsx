import { zodResolver } from '@hookform/resolvers/zod';
import { Sparkles, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { PosterImage } from '../../components/ui/PosterImage';
import { apiRequest, apiUploadFile } from '../../lib/api';
import { toLocalDateTimeInput } from '../../lib/format';
import type { EventCategory, EventItem } from '../../types';

const formSchema = z
  .object({
    title: z.string().trim().min(4, 'Title must be at least 4 characters').max(150),
    description: z.string().trim().min(20, 'Description must be at least 20 characters'),
    categoryId: z.string().min(1, 'Please choose a category'),
    venue: z.string().trim().min(2, 'Venue is required'),
    eventType: z.enum(['WORKSHOP', 'SEMINAR', 'HACKATHON', 'CULTURAL', 'SPORTS', 'CAREER', 'OTHER']),
    deliveryMode: z.enum(['IN_PERSON', 'ONLINE', 'HYBRID']).default('IN_PERSON'),
    department: z.string().trim().max(120).optional().default(''),
    tags: z.string().trim().max(250).optional().default(''),
    isFree: z.boolean().default(true),
    priceDollars: z.coerce.number().min(0).max(5000).default(0),
    waitlistEnabled: z.boolean().default(true),
    eligibility: z.string().trim().min(2, 'Eligibility criteria is required'),
    startTime: z.string().min(1, 'Start date and time required'),
    endTime: z.string().min(1, 'End date and time required'),
    registrationDeadline: z.string().min(1, 'Registration deadline required'),
    capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(50000),
  })
  .refine((data) => new Date(data.endTime) > new Date(data.startTime), {
    message: 'End time must be after start time',
    path: ['endTime'],
  })
  .refine((data) => new Date(data.registrationDeadline) <= new Date(data.startTime), {
    message: 'Registration deadline cannot be after event start time',
    path: ['registrationDeadline'],
  });

type EventFormValues = z.infer<typeof formSchema>;

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [posterUrl, setPosterUrl] = useState<string>(
    '/src/assets/images/poster_robotics_sprint_1795816721133.jpg'
  );
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [submitForApproval, setSubmitForApproval] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(isEdit);

  const [aiNotes, setAiNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      eventType: 'WORKSHOP' as const,
      deliveryMode: 'IN_PERSON' as const,
      department: '',
      tags: '',
      isFree: true,
      priceDollars: 0,
      waitlistEnabled: true,
      eligibility: 'Open to all enrolled students',
      capacity: 60,
    },
  });

  const isFreeValue = watch('isFree');
  const currentTitle = watch('title');
  const currentType = watch('eventType');
  const currentVenue = watch('venue');

  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    apiRequest<EventCategory[]>('/api/categories')
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLoadError('');
    apiRequest<EventItem>(`/api/events/${id}`)
      .then((ev) => {
        reset({
          title: ev.title,
          description: ev.description,
          categoryId: ev.categoryId,
          venue: ev.venue,
          eventType: ev.eventType,
          deliveryMode: ev.deliveryMode || 'IN_PERSON',
          department: ev.department || '',
          tags: ev.tags || '',
          isFree: ev.isFree ?? true,
          priceDollars: ev.priceInCents ? ev.priceInCents / 100 : 0,
          waitlistEnabled: ev.waitlistEnabled ?? true,
          eligibility: ev.eligibility,
          startTime: toLocalDateTimeInput(ev.startTime),
          endTime: toLocalDateTimeInput(ev.endTime),
          registrationDeadline: toLocalDateTimeInput(ev.registrationDeadline),
          capacity: ev.capacity,
        });
        if (ev.posterUrl) setPosterUrl(ev.posterUrl);
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Unable to load event.'))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPoster(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('poster', file);
      const data = await apiUploadFile<{ posterUrl: string }>(
        '/api/events/upload-poster',
        formData
      );
      setPosterUrl(data.posterUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload poster image.');
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleAiAssist = async (task: 'draft_description' | 'suggest_title_category') => {
    const seedNotes = aiNotes.trim() || currentTitle?.trim() || '';
    if (!seedNotes) {
      setAiMessage({
        type: 'error',
        text: 'Enter a brief topic note or event title first so the AI assistant can draft copy.',
      });
      return;
    }

    setAiLoading(true);
    setAiMessage(null);
    try {
      const res = await apiRequest<{
        suggestedTitle?: string;
        suggestedCategoryId?: string;
        suggestedTags?: string;
        generatedText: string;
      }>('/api/ai/organizer-assist', {
        method: 'POST',
        body: JSON.stringify({
          task,
          title: currentTitle || undefined,
          notes: seedNotes,
          eventType: currentType,
          venue: currentVenue || undefined,
          eventId: id || undefined,
        }),
      });

      if (task === 'suggest_title_category') {
        if (res.suggestedTitle) setValue('title', res.suggestedTitle, { shouldValidate: true });
        if (res.suggestedCategoryId) {
          setValue('categoryId', res.suggestedCategoryId, { shouldValidate: true });
        }
        if (res.suggestedTags) setValue('tags', res.suggestedTags);
        setAiMessage({
          type: 'success',
          text: 'Suggested title, category, and topic tags applied.',
        });
      } else {
        if (res.generatedText) {
          setValue('description', res.generatedText, { shouldValidate: true });
        }
        if (res.suggestedTags) setValue('tags', res.suggestedTags);
        setAiMessage({
          type: 'success',
          text: 'Event description drafted and populated below.',
        });
      }
    } catch (err) {
      setAiMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'AI organizer assistant unavailable.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const onSubmit = async (values: EventFormValues) => {
    setError('');
    try {
      const { priceDollars, ...rest } = values;
      const payload = {
        ...rest,
        department: rest.department?.trim() || null,
        tags: rest.tags?.trim() || null,
        priceInCents: rest.isFree ? 0 : Math.round((Number(priceDollars) || 0) * 100),
        startTime: new Date(values.startTime).toISOString(),
        endTime: new Date(values.endTime).toISOString(),
        registrationDeadline: new Date(values.registrationDeadline).toISOString(),
        posterUrl,
        ...(isEdit ? {} : { submitForApproval }),
      };

      if (isEdit && id) {
        await apiRequest(`/api/events/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/events', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      navigate('/organizer/events');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    }
  };

  return (
    <DashboardLayout
      title={isEdit ? 'Edit Event' : 'Create Campus Event'}
      breadcrumb={`Organizer Workspace / Events / ${isEdit ? 'Edit' : 'New'}`}
    >
      {loading ? (
        <div className="surface-card h-96 animate-pulse" />
      ) : loadError ? (
        <div className="max-w-3xl surface-card border-red-300 dark:border-red-700/60 p-6 space-y-4">
          <FeedbackBanner type="error" message={loadError} />
          <Link to="/organizer/events" className="raster-btn-secondary px-4 py-2 text-sm">
            Back to Manage Events
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="max-w-3xl surface-card p-6 sm:p-8 space-y-6"
        >
          {error ? <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} /> : null}

          {/* AI Copy Assistant */}
          <div className="border border-[var(--surface-rule)] bg-[var(--surface-bg)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wide">
                  AI Event Copy Assistant
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiNotes}
                onChange={(e) => setAiNotes(e.target.value)}
                placeholder="Brief notes (e.g. hands-on ROS2 rover workshop for engineering students)..."
                className="raster-input flex-1 px-3 py-2 text-xs"
              />
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => handleAiAssist('suggest_title_category')}
                className="raster-btn-secondary px-3 py-2 text-xs whitespace-nowrap disabled:opacity-50"
              >
                {aiLoading ? 'Working...' : 'Suggest Title & Category'}
              </button>
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => handleAiAssist('draft_description')}
                className="raster-btn-secondary px-3 py-2 text-xs whitespace-nowrap disabled:opacity-50"
              >
                {aiLoading ? 'Drafting...' : 'Draft Description'}
              </button>
            </div>
            {aiMessage ? (
              <p
                className={`text-xs ${
                  aiMessage.type === 'error'
                    ? 'text-[#ff3d00]'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {aiMessage.text}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Event Poster
              </label>
              <div className="overflow-hidden border border-[var(--surface-rule)]">
                <PosterImage src={posterUrl} alt="Event poster preview" aspectClassName="aspect-[4/3]" />
              </div>
              <label className="raster-btn-secondary px-3.5 py-2 text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingPoster ? 'Uploading...' : 'Upload Poster Image (JPG/PNG/WebP)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePosterUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Event Title
                </label>
                <input
                  type="text"
                  {...register('title')}
                  placeholder="Annual AI & Robotics Workshop"
                  className="raster-input w-full px-3.5 py-2.5 text-sm"
                />
                {errors.title ? (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {errors.title.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Category
                </label>
                <select
                  {...register('categoryId')}
                  className="raster-input w-full px-3.5 py-2.5 text-sm"
                >
                  <option value="">Select category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId ? (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {errors.categoryId.message}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Event Format
                  </label>
                  <select
                    {...register('eventType')}
                    className="raster-input w-full px-3 py-2.5 text-sm"
                  >
                    <option value="WORKSHOP">Workshop</option>
                    <option value="HACKATHON">Hackathon</option>
                    <option value="SEMINAR">Seminar</option>
                    <option value="CAREER">Career Forum</option>
                    <option value="CULTURAL">Cultural</option>
                    <option value="SPORTS">Sports</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Delivery Mode
                  </label>
                  <select
                    {...register('deliveryMode')}
                    className="raster-input w-full px-3 py-2.5 text-sm"
                  >
                    <option value="IN_PERSON">In-Person</option>
                    <option value="ONLINE">Online</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={5}
              {...register('description')}
              placeholder="Provide agenda, speakers, prerequisites, and what attendees should bring..."
              className="raster-input w-full px-3.5 py-2.5 text-sm"
            />
            {errors.description ? (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Venue / Room
              </label>
              <input
                type="text"
                {...register('venue')}
                placeholder="Engineering Hall, Auditorium B"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              />
              {errors.venue ? (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.venue.message}
                </p>
              ) : null}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Maximum Capacity
              </label>
              <input
                type="number"
                min={1}
                {...register('capacity')}
                className="raster-input w-full px-3.5 py-2.5 text-sm tabular-nums"
              />
              {errors.capacity ? (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.capacity.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Host Department
              </label>
              <input
                type="text"
                {...register('department')}
                placeholder="Computer Science & Engineering"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Topic Tags (comma-separated)
              </label>
              <input
                type="text"
                {...register('tags')}
                placeholder="ai, robotics, hardware, systems"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Eligibility Criteria
            </label>
            <input
              type="text"
              {...register('eligibility')}
              className="raster-input w-full px-3.5 py-2.5 text-sm"
            />
            {errors.eligibility ? (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                {errors.eligibility.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                {...register('isFree')}
                className="w-4 h-4 accent-[#0047ff] dark:accent-[#dff044]"
              />
              <span>Free Admission</span>
            </label>

            {!isFreeValue ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Ticket Price (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.50"
                  {...register('priceDollars')}
                  className="raster-input w-full px-3 py-2 text-sm tabular-nums"
                />
              </div>
            ) : (
              <div />
            )}

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                {...register('waitlistEnabled')}
                className="w-4 h-4 accent-[#0047ff] dark:accent-[#dff044]"
              />
              <span>Enable Auto-Waitlist</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Start Date & Time
              </label>
              <input
                type="datetime-local"
                {...register('startTime')}
                className="raster-input w-full px-3 py-2 text-sm"
              />
              {errors.startTime ? (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.startTime.message}
                </p>
              ) : null}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                End Date & Time
              </label>
              <input
                type="datetime-local"
                {...register('endTime')}
                className="raster-input w-full px-3 py-2 text-sm"
              />
              {errors.endTime ? (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.endTime.message}
                </p>
              ) : null}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Registration Deadline
              </label>
              <input
                type="datetime-local"
                {...register('registrationDeadline')}
                className="raster-input w-full px-3 py-2 text-sm"
              />
              {errors.registrationDeadline ? (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.registrationDeadline.message}
                </p>
              ) : null}
            </div>
          </div>

          {!isEdit ? (
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 pt-2">
              <input
                type="checkbox"
                checked={submitForApproval}
                onChange={(e) => setSubmitForApproval(e.target.checked)}
                className="w-4 h-4 border-slate-400 dark:border-slate-600 accent-[#0047ff] dark:accent-[#dff044]"
              />
              <span>Submit immediately for administrator approval (uncheck to save as Draft)</span>
            </label>
          ) : null}

          <div className="pt-4 border-t border-[var(--surface-rule-soft)] flex items-center justify-end gap-3">
            <Link to="/organizer/events" className="raster-btn-secondary px-4 py-2 text-sm">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="raster-btn-primary px-5 py-2 text-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
