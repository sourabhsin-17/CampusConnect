import { Bookmark, Calendar, LayoutGrid, Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { EventsCalendar } from '../components/events/EventsCalendar';
import { Navbar } from '../components/layout/Navbar';
import { BitmapGlyphText } from '../components/raster/BitmapGlyphText';
import { EmptyState } from '../components/ui/EmptyState';
import { apiRequest } from '../lib/api';
import { useSavedEvents } from '../lib/bookmarks';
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
  const [department, setDepartment] = useState(searchParams.get('department') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [deliveryMode, setDeliveryMode] = useState(searchParams.get('deliveryMode') || '');
  const [pricing, setPricing] = useState(searchParams.get('pricing') || 'all');
  const [eligibility, setEligibility] = useState(searchParams.get('eligibility') || '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '');
  const rawSort = searchParams.get('sort') || 'upcoming';
  const [sort, setSort] = useState<'upcoming' | 'newest' | 'popular' | 'recommended'>(
    ['newest', 'popular', 'recommended'].includes(rawSort)
      ? (rawSort as 'newest' | 'popular' | 'recommended')
      : 'upcoming'
  );
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(
      searchParams.get('department') ||
        searchParams.get('location') ||
        searchParams.get('deliveryMode') ||
        (searchParams.get('pricing') && searchParams.get('pricing') !== 'all') ||
        searchParams.get('eligibility')
    )
  );
  const [savedOnly, setSavedOnly] = useState(searchParams.get('saved') === '1');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const isCalendarView = searchParams.get('view') === 'calendar';
  const { savedIds } = useSavedEvents();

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
    if (department.trim()) params.set('department', department.trim());
    if (location.trim()) params.set('location', location.trim());
    if (deliveryMode) params.set('deliveryMode', deliveryMode);
    if (pricing !== 'all') params.set('pricing', pricing);
    if (eligibility.trim()) params.set('eligibility', eligibility.trim());
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    params.set('sort', sort);
    params.set('page', isCalendarView || savedOnly ? '1' : String(page));
    params.set('limit', isCalendarView || savedOnly ? '50' : '12');
    if (isCalendarView) params.set('view', 'calendar');
    if (savedOnly) params.set('saved', '1');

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
  }, [
    q,
    categoryId,
    eventType,
    availability,
    department,
    location,
    deliveryMode,
    pricing,
    eligibility,
    dateFrom,
    dateTo,
    sort,
    page,
    isCalendarView,
    savedOnly,
    setSearchParams,
  ]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const displayedEvents = useMemo(() => {
    if (!savedOnly) return events;
    return events.filter((ev) => savedIds.includes(ev.id));
  }, [events, savedOnly, savedIds]);

  const displayedTotal = savedOnly ? displayedEvents.length : pagination.total;

  const setViewMode = (mode: 'grid' | 'calendar') => {
    const next = new URLSearchParams(searchParams);
    if (mode === 'calendar') {
      next.set('view', 'calendar');
      next.set('page', '1');
    } else {
      next.delete('view');
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setQ('');
    setCategoryId('');
    setEventType('');
    setAvailability('all');
    setDepartment('');
    setLocation('');
    setDeliveryMode('');
    setPricing('all');
    setEligibility('');
    setDateFrom('');
    setDateTo('');
    setSort('upcoming');
    setSavedOnly(false);
    setPage(1);
  };

  return (
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 raster-container py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-4 border-b border-[var(--surface-rule)]">
          <div className="flex items-center gap-4">
            <BitmapGlyphText text={isCalendarView ? 'CAL' : 'EVT'} pixelSize={3} gap={1} />
            <div className="flex items-baseline gap-3">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                {isCalendarView ? 'Events Calendar' : 'Events'}
              </h1>
              <p className="font-mono text-xs sm:text-sm surface-muted tabular-nums">
                {displayedTotal} {displayedTotal === 1 ? 'event' : 'events'}
              </p>
            </div>
          </div>

          <div className="flex items-center border border-[var(--surface-rule)] bg-[#eef2f8] dark:bg-[#14171d]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold step-transition whitespace-nowrap ${
                !isCalendarView
                  ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                  : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#dff044]/40 dark:hover:bg-[#232936]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-l border-[var(--surface-rule)] step-transition whitespace-nowrap ${
                isCalendarView
                  ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                  : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#dff044]/40 dark:hover:bg-[#232936]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="surface-card p-5 mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 surface-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Semantic search (e.g. robotics, ML, career, biotech)..."
                className="raster-input w-full pl-10 pr-4 py-2.5 text-sm"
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
                className="raster-input w-full px-3.5 py-2.5 text-sm"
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
                className="raster-input w-full px-3.5 py-2.5 text-sm"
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
                  const val = e.target.value;
                  setSort(
                    ['newest', 'popular', 'recommended'].includes(val)
                      ? (val as 'newest' | 'popular' | 'recommended')
                      : 'upcoming'
                  );
                  setPage(1);
                }}
                aria-label="Sort events"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="upcoming">Upcoming</option>
                <option value="recommended">Recommended</option>
                <option value="popular">Most Popular</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--surface-rule-soft)]">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-[var(--surface-rule)] bg-[#dce2ec] dark:bg-[#14171d] overflow-x-auto">
                <button
                  type="button"
                  onClick={() => {
                    setAvailability('all');
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold step-transition whitespace-nowrap ${
                    availability === 'all'
                      ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                      : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#eef2f8] dark:hover:bg-[#232936]'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvailability('open');
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold border-l border-[var(--surface-rule)] step-transition whitespace-nowrap ${
                    availability === 'open'
                      ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                      : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#eef2f8] dark:hover:bg-[#232936]'
                  }`}
                >
                  Open Seats
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvailability('waitlist');
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold border-l border-[var(--surface-rule)] step-transition whitespace-nowrap ${
                    availability === 'waitlist'
                      ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                      : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#eef2f8] dark:hover:bg-[#232936]'
                  }`}
                >
                  Waitlist Open
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSavedOnly((prev) => !prev);
                    setPage(1);
                  }}
                  aria-pressed={savedOnly}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border-l border-[var(--surface-rule)] step-transition whitespace-nowrap tabular-nums ${
                    savedOnly
                      ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                      : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#eef2f8] dark:hover:bg-[#232936]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${savedOnly ? 'fill-current' : ''}`} />
                  <span>Saved ({savedIds.length})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs surface-muted">
                <span>From</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  className="raster-input px-2.5 py-1.5 text-xs font-mono"
                />
                <span>To</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  className="raster-input px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--surface-fg)] hover:text-[#0047ff] dark:hover:text-[#dff044] whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showAdvanced ? 'Hide Filters' : 'More Filters'}</span>
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[var(--surface-fg)] underline underline-offset-4 hover:text-[#0047ff] dark:hover:text-[#dff044]"
              >
                Reset
              </button>
            </div>
          </div>

          {showAdvanced ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-[var(--surface-rule-soft)]">
              <input
                type="text"
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  setPage(1);
                }}
                placeholder="Department (e.g. Computer Science)"
                aria-label="Filter by department"
                className="raster-input px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setPage(1);
                }}
                placeholder="Venue / Building (e.g. Hargrove)"
                aria-label="Filter by venue"
                className="raster-input px-3 py-2 text-xs"
              />
              <select
                value={deliveryMode}
                onChange={(e) => {
                  setDeliveryMode(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by delivery mode"
                className="raster-input px-3 py-2 text-xs"
              >
                <option value="">All Modes</option>
                <option value="IN_PERSON">In-Person</option>
                <option value="ONLINE">Online</option>
                <option value="HYBRID">Hybrid</option>
              </select>
              <select
                value={pricing}
                onChange={(e) => {
                  setPricing(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by pricing"
                className="raster-input px-3 py-2 text-xs"
              >
                <option value="all">Free & Paid</option>
                <option value="free">Free Only</option>
                <option value="paid">Paid Only</option>
              </select>
              <input
                type="text"
                value={eligibility}
                onChange={(e) => {
                  setEligibility(e.target.value);
                  setPage(1);
                }}
                placeholder="Eligibility (e.g. Undergraduate)"
                aria-label="Filter by eligibility"
                className="raster-input px-3 py-2 text-xs"
              />
            </div>
          ) : null}
        </div>

        {error ? (
          <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#ff3d00]">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadEvents}
              className="raster-btn-primary px-4 py-2 text-xs self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="surface-card h-80 animate-pulse" />
            ))}
          </div>
        ) : isCalendarView ? (
          <EventsCalendar events={displayedEvents} />
        ) : displayedEvents.length === 0 ? (
          <EmptyState
            icon={savedOnly ? Bookmark : Calendar}
            title={savedOnly ? 'No saved events match' : 'No events found'}
            description={
              savedOnly
                ? 'Bookmark events from the directory to keep track of them here.'
                : 'Adjust your search or filters to see more events.'
            }
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="raster-btn-primary px-4 py-2 text-sm"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {!savedOnly && pagination.totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="raster-btn-secondary px-4 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="font-mono text-sm surface-muted tabular-nums">
                  Page {page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="raster-btn-secondary px-4 py-2 text-sm disabled:opacity-40"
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
