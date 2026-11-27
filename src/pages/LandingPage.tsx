import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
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

const FAQS = [
  {
    q: 'How do digital QR tickets work?',
    a: 'Your unique QR pass is issued right after registration and available anytime in Digital Tickets.',
  },
  {
    q: 'When do I get my certificate?',
    a: 'PDF certificates unlock automatically once an organizer scans your pass or marks attendance.',
  },
  {
    q: 'Who approves campus events?',
    a: 'Campus administrators review and approve organizer submissions before registration opens.',
  },
];

const STEP_GRADIENTS = [
  'from-white/85 to-sky-100/70',
  'from-white/85 to-indigo-100/70',
  'from-white/85 to-teal-100/65',
  'from-white/85 to-amber-100/60',
];

const CATEGORY_TINTS = [
  'from-white/85 to-indigo-100/55 hover:to-indigo-100/80',
  'from-white/85 to-rose-100/55 hover:to-rose-100/80',
  'from-white/85 to-sky-100/55 hover:to-sky-100/80',
  'from-white/85 to-teal-100/55 hover:to-teal-100/80',
  'from-white/85 to-amber-100/50 hover:to-amber-100/75',
  'from-white/85 to-violet-100/55 hover:to-violet-100/80',
];

export default function LandingPage() {
  const location = useLocation();
  const [data, setData] = useState<FeaturedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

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
    <div className="min-h-screen bg-gradient-to-br from-sky-100/75 via-indigo-100/60 to-rose-100/55 text-slate-800 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-indigo-200/50 bg-gradient-to-br from-indigo-100/80 via-sky-100/70 to-amber-50/80">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-300/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-0 w-[28rem] h-[28rem] rounded-full bg-rose-200/35 blur-3xl"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  Discover campus events, effortlessly.
                </h1>
                <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg">
                  Register in seconds, check in with QR passes, and download verified certificates.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3.5">
                  <Link
                    to="/events"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-indigo-500/90 via-slate-600 to-sky-600/85 rounded-xl hover:from-indigo-600/90 hover:to-sky-700/85 shadow-sm transition-all whitespace-nowrap"
                  >
                    <span>Explore Events</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-slate-700 bg-white/85 backdrop-blur-sm border border-white/80 rounded-xl hover:bg-white transition-colors whitespace-nowrap shadow-xs"
                  >
                    Get Started
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border-2 border-white/80 shadow-md bg-gradient-to-br from-indigo-100/50 to-amber-100/50">
                  <PosterImage
                    src="/src/assets/images/hero_campus_evening_1795816720071.jpg"
                    alt="University campus courtyard gathering at sunset"
                    aspectClassName="aspect-[16/10]"
                  />
                </div>
              </div>
            </div>

            {/* Mild Gradient Metrics Strip */}
            <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Live Events', value: data ? data.stats.publishedEvents : '—', bg: 'from-white/85 to-indigo-100/75' },
                { label: 'Students', value: data ? data.stats.activeStudents : '—', bg: 'from-white/85 to-sky-100/75' },
                { label: 'Registrations', value: data ? data.stats.confirmedRegistrations : '—', bg: 'from-white/85 to-rose-100/65' },
                { label: 'Certificates', value: data ? data.stats.certificatesIssued : '—', bg: 'from-white/85 to-teal-100/70' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-xl border border-white/80 bg-gradient-to-br ${stat.bg} px-5 py-4 backdrop-blur-sm shadow-xs`}
                >
                  <p className="font-display text-2xl sm:text-3xl font-bold text-slate-800 tabular-nums">
                    {stat.value}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Upcoming Events */}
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
                  className="bg-white/75 border border-white/70 rounded-xl h-80 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="bg-rose-50/90 border border-rose-200/80 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-rose-800">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadFeatured}
                className="px-4 py-2 text-xs font-medium text-white bg-rose-600/90 rounded-lg hover:bg-rose-700 transition-colors self-start sm:self-auto whitespace-nowrap"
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
            <div className="bg-white/80 border border-white/80 rounded-xl p-8 text-center text-sm text-slate-500">
              No upcoming events right now.
            </div>
          )}
        </section>

        {/* Browse by Categories */}
        <section
          id="categories"
          className="scroll-mt-16 py-14 bg-gradient-to-r from-violet-100/70 via-sky-100/70 to-teal-100/65 border-y border-indigo-200/50"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight mb-7">
              Categories
            </h2>

            {error ? (
              <div className="bg-rose-50/90 border border-rose-200/80 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-rose-800">
                <span>Unable to load categories ({error}).</span>
                <button
                  type="button"
                  onClick={loadFeatured}
                  className="px-4 py-2 text-xs font-medium text-white bg-rose-600/90 rounded-lg hover:bg-rose-700 transition-colors self-start sm:self-auto whitespace-nowrap"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(data?.categories || []).map((cat, idx) => (
                  <Link
                    key={cat.id}
                    to={`/events?categoryId=${cat.id}`}
                    className={`group px-5 py-4 rounded-xl border border-white/80 bg-gradient-to-br ${
                      CATEGORY_TINTS[idx % CATEGORY_TINTS.length]
                    } backdrop-blur-sm transition-all flex items-center justify-between gap-3 shadow-xs`}
                  >
                    <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-700 transition-colors">
                      {cat.name}
                    </span>
                    <span className="inline-flex items-center gap-2 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      <span>{cat.eventCount ?? 0} live</span>
                      <ArrowRight className="w-3.5 h-3.5 text-indigo-500 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="scroll-mt-16 py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight mb-7">
            How It Works
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { title: '01. Browse', body: 'Filter approved campus events by topic or date.' },
              { title: '02. Register', body: 'Reserve your seat and get an instant QR pass.' },
              { title: '03. Check In', body: 'Scan your QR ticket at the venue entrance.' },
              { title: '04. Certificate', body: 'Download your verified PDF certificate.' },
            ].map((step, index) => (
              <div
                key={step.title}
                className={`rounded-xl border border-white/80 bg-gradient-to-br ${STEP_GRADIENTS[index]} backdrop-blur-sm p-5 shadow-xs`}
              >
                <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>

          {/* Minimal Role Split Banner */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl border border-white/80 bg-gradient-to-r from-indigo-100/75 via-white/85 to-sky-100/75 backdrop-blur-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Students</h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  Join events, manage tickets, and save certificates.
                </p>
              </div>
              <Link
                to="/register?role=STUDENT"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-indigo-500/90 to-sky-600/85 rounded-lg hover:from-indigo-600/90 hover:to-sky-700/85 whitespace-nowrap self-start sm:self-auto"
              >
                <span>Student Sign Up</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-xl border border-white/80 bg-gradient-to-r from-teal-100/70 via-white/85 to-amber-100/65 backdrop-blur-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Organizers</h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  Host events, scan passes, and export rosters.
                </p>
              </div>
              <Link
                to="/register?role=ORGANIZER"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white/90 border border-slate-200/80 rounded-lg hover:bg-white whitespace-nowrap self-start sm:self-auto"
              >
                <span>Organizer Sign Up</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="scroll-mt-16 py-14 bg-gradient-to-b from-sky-100/55 via-indigo-100/55 to-rose-100/45 border-t border-indigo-200/50"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-center">
              FAQ
            </h2>

            <div className="mt-7 divide-y divide-slate-200/60 border border-white/80 rounded-xl overflow-hidden bg-white/85 backdrop-blur-sm shadow-xs">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-indigo-50/40 transition-colors"
                    >
                      <span className="text-sm font-medium text-slate-800">{faq.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen ? (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                        {faq.a}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Mild Pastel Footer */}
      <footer className="bg-gradient-to-r from-indigo-100/80 via-sky-100/75 to-teal-100/70 border-t border-indigo-200/50 text-slate-600 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-800">CampusConnect</span>
            <span className="text-xs text-slate-500">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <Link to="/events" className="hover:text-indigo-700 transition-colors">
              Events
            </Link>
            <Link to="/verify-certificate" className="hover:text-indigo-700 transition-colors">
              Verify Certificate
            </Link>
            <Link to="/login" className="hover:text-indigo-700 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-indigo-700 transition-colors">
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
