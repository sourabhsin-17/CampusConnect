import { Calendar, Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { Navbar } from '../components/layout/Navbar';
import { EmptyState } from '../components/ui/EmptyState';
import { apiRequest } from '../lib/api';
import type { EventCategory, EventItem } from '../types';

interface EventsResponse {
  events: EventItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [eventType, setEventType] = useState(searchParams.get('eventType') || '');
  const [availability, setAvailability] = useState(searchParams.get('availability') || 'all');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '');
  const [sort, setSort] = useState<'upcoming' | 'newest'>(
    searchParams.get('sort') === 'newest' ? 'newest' : 'upcoming'
  );
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  useEffect(() => {
    apiRequest<EventCategory[]>('/api/categories')
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const loadEvents = useCallback(async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (categoryId) params.set('categoryId', categoryId);
    if (eventType) params.set('eventType', eventType);
    if (availability !== 'all') params.set('availability', availability);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '12');

    setSearchParams(params, { replace: true });
    setLoading(true);
    setError('');

    try {
      const res = await apiRequest<EventsResponse>(`/api/events?${params.toString()}`);
      setEvents(res.events);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, [q, categoryId, eventType, availability, dateFrom, dateTo, sort, page, setSearchParams]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const resetFilters = () => {
    setQ('');
    setCategoryId('');
    setEventType('');
    setAvailability('all');
    setDateFrom('');
    setDateTo('');
    setSort('upcoming');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100/75 via-indigo-100/60 to-rose-100/55 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
              Events
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Browse approved workshops, hackathons, and campus programs.
            </p>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
            {pagination.total} {pagination.total === 1 ? 'event' : 'events'}
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white/85 backdrop-blur-sm border border-white/80 rounded-xl p-5 mb-8 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by event name, venue, or keyword..."
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={eventType}
                onChange={(e) => {
                  setEventType(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by event type"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="">All Formats</option>
                <option value="WORKSHOP">Workshop</option>
                <option value="HACKATHON">Hackathon</option>
                <option value="SEMINAR">Seminar</option>
                <option value="CAREER">Career Forum</option>
                <option value="CULTURAL">Cultural</option>
                <option value="SPORTS">Sports</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value === 'newest' ? 'newest' : 'upcoming');
                  setPage(1);
                }}
                aria-label="Sort events"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="upcoming">Sort: Upcoming</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setAvailability('all');
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    availability === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Events
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvailability('open');
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    availability === 'open'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Open Seats Only
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <span>From</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md text-xs"
                />
                <span>To</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md text-xs"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Reset filters
            </button>
          </div>
        </div>

        {error ? (
          <div className="bg-rose-50/85 border border-rose-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-rose-800">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadEvents}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600/90 rounded-lg hover:bg-rose-700 transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white/75 border border-slate-200/70 rounded-2xl h-80 animate-pulse"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No events match your filters"
            description="Try adjusting your search or filter options."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-indigo-500/90 to-sky-600/85 rounded-lg hover:from-indigo-600 hover:to-sky-700"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {pagination.totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 text-sm font-medium bg-white/85 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-white"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600 tabular-nums">
                  Page {page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 text-sm font-medium bg-white/85 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-white"
                >
                  Next
                </button>
              </div>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
