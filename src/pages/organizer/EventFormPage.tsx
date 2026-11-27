import { zodResolver } from '@hookform/resolvers/zod';
import { Upload } from 'lucide-react';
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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      eventType: 'WORKSHOP' as const,
      eligibility: 'Open to all enrolled students',
      capacity: 60,
    },
  });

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

  const onSubmit = async (values: EventFormValues) => {
    setError('');
    try {
      const payload = {
        ...values,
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
        <div className="bg-white border border-slate-200 rounded-xl h-96 animate-pulse" />
      ) : loadError ? (
        <div className="max-w-3xl bg-white border border-red-200 rounded-xl p-6 space-y-4">
          <FeedbackBanner type="error" message={loadError} />
          <Link
            to="/organizer/events"
            className="inline-block px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Back to Manage Events
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
        >
          {error ? <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} /> : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Event Poster</label>
              <div className="rounded-lg overflow-hidden border border-slate-200">
                <PosterImage src={posterUrl} alt="Event poster preview" aspectClassName="aspect-[4/3]" />
              </div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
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
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Event Title</label>
                <input
                  type="text"
                  {...register('title')}
                  placeholder="Annual AI & Robotics Workshop"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                {errors.title ? (
                  <p className="text-xs text-red-600 mt-1">{errors.title.message}</p>
                ) : null}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
                <select
                  {...register('categoryId')}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  <option value="">Select category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId ? (
                  <p className="text-xs text-red-600 mt-1">{errors.categoryId.message}</p>
                ) : null}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Event Format</label>
                <select
                  {...register('eventType')}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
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
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={5}
              {...register('description')}
              placeholder="Provide agenda, speakers, prerequisites, and what attendees should bring..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            {errors.description ? (
              <p className="text-xs text-red-600 mt-1">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Venue / Room</label>
              <input
                type="text"
                {...register('venue')}
                placeholder="Engineering Hall, Auditorium B"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              {errors.venue ? (
                <p className="text-xs text-red-600 mt-1">{errors.venue.message}</p>
              ) : null}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Maximum Capacity
              </label>
              <input
                type="number"
                min={1}
                {...register('capacity')}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 tabular-nums"
              />
              {errors.capacity ? (
                <p className="text-xs text-red-600 mt-1">{errors.capacity.message}</p>
              ) : null}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Eligibility Criteria
            </label>
            <input
              type="text"
              {...register('eligibility')}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            {errors.eligibility ? (
              <p className="text-xs text-red-600 mt-1">{errors.eligibility.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Start Date & Time
              </label>
              <input
                type="datetime-local"
                {...register('startTime')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              {errors.startTime ? (
                <p className="text-xs text-red-600 mt-1">{errors.startTime.message}</p>
              ) : null}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                End Date & Time
              </label>
              <input
                type="datetime-local"
                {...register('endTime')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              {errors.endTime ? (
                <p className="text-xs text-red-600 mt-1">{errors.endTime.message}</p>
              ) : null}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Registration Deadline
              </label>
              <input
                type="datetime-local"
                {...register('registrationDeadline')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              {errors.registrationDeadline ? (
                <p className="text-xs text-red-600 mt-1">{errors.registrationDeadline.message}</p>
              ) : null}
            </div>
          </div>

          {!isEdit ? (
            <label className="flex items-center gap-2.5 text-sm text-slate-700 pt-2">
              <input
                type="checkbox"
                checked={submitForApproval}
                onChange={(e) => setSubmitForApproval(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
              />
              <span>Submit immediately for administrator approval (uncheck to save as Draft)</span>
            </label>
          ) : null}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <Link
              to="/organizer/events"
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
