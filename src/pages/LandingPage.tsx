import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { Navbar } from '../components/layout/Navbar';
import { PosterImage } from '../components/ui/PosterImage';
import { apiRequest } from '../lib/api';
import type { EventCategory, EventItem } from '../types';

interface FeaturedResponse {
  events: EventItem[];
  categories: EventCategory[];
  stats: {
    publishedEvents: number;
    activeStudents: number;
    confirmedRegistrations: number;
    certificatesIssued: number;
  };
}

export default function LandingPage() {
  const location = useLocation();
  const [data, setData] = useState<FeaturedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeatured = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<FeaturedResponse>('/api/events/featured');
      setData(res);
    } catch (err) {
      setData(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the CampusConnect API right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeatured();
  }, [loadFeatured]);

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.slice(1);
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [location.hash, loading]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/90 to-sky-100/80 text-slate-800 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-br from-white/90 via-indigo-50/70 to-sky-100/70">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-200/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-0 w-[26rem] h-[26rem] rounded-full bg-sky-200/35 blur-3xl"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] [text-wrap:balance]">
                  Campus events, all in one place.
                </h1>
                <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg">
                  Browse approved events, claim QR passes, and download verified certificates.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to="/events"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-xs transition-colors whitespace-nowrap"
                  >
                    <span>Explore Events</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    Create Account
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-white shadow-lg ring-1 ring-slate-900/5">
                  <PosterImage
                    src="/src/assets/images/hero_campus_evening_1795816720071.jpg"
                    alt="University campus courtyard gathering at sunset"
                    aspectClassName="aspect-[16/10]"
                  />
                </div>
              </div>
            </div>

            {/* Key Platform Counts */}
            <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Live Events', value: data ? data.stats.publishedEvents : '—' },
                { label: 'Students', value: data ? data.stats.activeStudents : '—' },
                { label: 'Registrations', value: data ? data.stats.confirmedRegistrations : '—' },
                { label: 'Certificates', value: data ? data.stats.certificatesIssued : '—' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200/70 bg-white/90 backdrop-blur-sm px-5 py-4 shadow-xs"
                >
                  <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                    {stat.value}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Upcoming Events */}
        <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-7">
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Upcoming Events
            </h2>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white/80 border border-slate-200/70 rounded-2xl h-80 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-rose-800">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadFeatured}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors self-start sm:self-auto whitespace-nowrap"
              >
                Retry
              </button>
            </div>
          ) : data && data.events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {data.events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-8 text-center text-sm text-slate-500">
              No upcoming events right now.
            </div>
          )}
        </section>

        {/* Categories */}
        <section
          id="categories"
          className="scroll-mt-16 py-14 bg-white/55 border-y border-slate-200/70 backdrop-blur-xs"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight mb-7">
              Categories
            </h2>

            {error ? (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-rose-800">
                <span>Unable to load categories ({error}).</span>
                <button
                  type="button"
                  onClick={loadFeatured}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors self-start sm:self-auto whitespace-nowrap"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(data?.categories || []).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/events?categoryId=${cat.id}`}
                    className="group px-5 py-4 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-300 hover:shadow-sm transition-all flex items-center justify-between gap-3"
                  >
                    <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-700 transition-colors">
                      {cat.name}
                    </span>
                    <span className="inline-flex items-center gap-2 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      <span>{cat.eventCount ?? 0}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Compact Callout */}
        <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 backdrop-blur-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xs">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Organizing a campus event?
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Publish schedules, scan QR passes, and issue certificates.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/register?role=ORGANIZER"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors whitespace-nowrap"
              >
                <span>Host an Event</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/verify-certificate"
                className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Verify Certificate
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white/75 border-t border-slate-200/70 text-slate-600 py-7">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-900">CampusConnect</span>
            <span className="text-xs text-slate-500">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <Link to="/events" className="hover:text-indigo-600 transition-colors">
              Events
            </Link>
            <Link to="/verify-certificate" className="hover:text-indigo-600 transition-colors">
              Verify Certificate
            </Link>
            <Link to="/login" className="hover:text-indigo-600 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-indigo-600 transition-colors">
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
