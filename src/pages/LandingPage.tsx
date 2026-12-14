import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { Navbar } from '../components/layout/Navbar';
import { BadgeCanvas } from '../components/raster/BadgeCanvas';
import { BitmapGlyphText } from '../components/raster/BitmapGlyphText';
import { HeroRasterCanvas } from '../components/raster/HeroRasterCanvas';
import { apiRequest } from '../lib/api';
import { getTrackAccent, SITE_DATA } from '../data/siteData';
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
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Navbar />

      <main className="flex-1">
        {/* Surface 1: Low-Glare Ink Hero + Interactive Raster Matrix */}
        <section
          data-surface="ink"
          className="surface-section border-b border-[var(--surface-rule)] py-12 lg:py-16"
        >
          <div className="raster-container">
            <div className="raster-grid items-center">
              <div className="col-span-4 sm:col-span-8 lg:col-span-6 space-y-6">
                <div className="flex items-center gap-4">
                  <BitmapGlyphText
                    text={SITE_DATA.edition}
                    pixelSize={4}
                    gap={1}
                    className="text-[#dff044]"
                    label="26/27 Academic Edition"
                  />
                  <span className="font-mono text-xs font-semibold tracking-wide text-[#dff044]">
                    University Event Registry
                  </span>
                </div>

                <h1 className="font-display text-[clamp(2.5rem,5vw,4.5rem)] font-extrabold tracking-tight leading-[1.02]">
                  Campus events, all in one place.
                </h1>

                <p className="text-base sm:text-lg surface-muted leading-relaxed max-w-lg">
                  {SITE_DATA.tagline}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link to="/events" className="raster-btn-primary px-5 py-3 text-sm">
                    <span>Explore Events</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link to="/events?view=calendar" className="raster-btn-secondary px-5 py-3 text-sm">
                    Open Calendar
                  </Link>
                </div>
              </div>

              <div className="col-span-4 sm:col-span-8 lg:col-span-6">
                <HeroRasterCanvas
                  publishedEvents={data?.stats.publishedEvents ?? 6}
                  activeStudents={data?.stats.activeStudents ?? 42}
                />
              </div>
            </div>

            {/* 4-Column Tabular Metrics Strip */}
            <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-[var(--surface-rule)] bg-[var(--surface-card)]">
              {[
                { label: 'Live Events', value: data ? data.stats.publishedEvents : '—' },
                { label: 'Students', value: data ? data.stats.activeStudents : '—' },
                { label: 'Registrations', value: data ? data.stats.confirmedRegistrations : '—' },
                { label: 'Certificates', value: data ? data.stats.certificatesIssued : '—' },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`px-5 py-4 ${
                    idx < 3 ? 'border-b lg:border-b-0 lg:border-r border-[var(--surface-rule)]' : ''
                  } ${idx === 0 || idx === 2 ? 'border-r lg:border-r border-[var(--surface-rule)]' : ''}`}
                >
                  <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#dff044] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="font-mono text-xs surface-muted mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Surface 2: Paper Upcoming Events */}
        <section
          data-surface="paper"
          className="surface-section border-b border-[var(--surface-rule)] py-14"
        >
          <div className="raster-container">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-4 border-b border-[var(--surface-rule)]">
              <div className="flex items-center gap-4">
                <BitmapGlyphText text="01" pixelSize={4} gap={1} />
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    Upcoming Events
                  </h2>
                </div>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline underline-offset-4 whitespace-nowrap"
              >
                <span>View full catalog</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="surface-card h-80 animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={loadFeatured}
                  className="raster-btn-primary px-4 py-2 text-xs self-start sm:self-auto"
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
              <div className="surface-card p-8 text-center text-sm surface-muted">
                No upcoming events right now.
              </div>
            )}
          </div>
        </section>

        {/* Surface 3: Ink Categories & Track Directory */}
        <section
          id="categories"
          data-surface="ink"
          className="surface-section scroll-mt-16 border-b border-[var(--surface-rule)] py-14"
        >
          <div className="raster-container">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-4 border-b border-[var(--surface-rule)]">
              <div className="flex items-center gap-4">
                <BitmapGlyphText text="02" pixelSize={4} gap={1} className="text-[#e9ff32]" />
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Program Tracks & Categories
                </h2>
              </div>
              <span className="font-mono text-xs surface-muted tabular-nums">
                {data?.categories.length ?? 0} active tracks
              </span>
            </div>

            {error ? (
              <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
                <span>Unable to load categories ({error}).</span>
                <button
                  type="button"
                  onClick={loadFeatured}
                  className="raster-btn-primary px-4 py-2 text-xs self-start sm:self-auto"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(data?.categories || []).map((cat, idx) => {
                  const accent = getTrackAccent(cat.name);
                  return (
                    <Link
                      key={cat.id}
                      to={`/events?categoryId=${cat.id}`}
                      className="group surface-card raster-lift p-5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-3 h-8 shrink-0"
                          style={{ backgroundColor: accent }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] surface-muted tabular-nums">
                            0{idx + 1}
                          </p>
                          <span className="text-base font-bold text-[var(--surface-fg)] group-hover:text-[#e9ff32] step-transition truncate block">
                            {cat.name}
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-2 font-mono text-xs surface-muted tabular-nums whitespace-nowrap shrink-0">
                        <span>{String(cat.eventCount ?? 0).padStart(2, '0')}</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 step-transition" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Surface 4: Paper Interactive Pass Preview & Organizer Callout */}
        <section
          data-surface="paper"
          className="surface-section border-b border-[var(--surface-rule)] py-14"
        >
          <div className="raster-container">
            <div className="raster-grid items-stretch">
              <div className="col-span-4 sm:col-span-8 lg:col-span-5 surface-card p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <BitmapGlyphText text="03" pixelSize={4} gap={1} />
                  <h2 className="mt-5 font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    Organizing a campus event?
                  </h2>
                  <p className="mt-3 text-sm sm:text-base surface-muted leading-relaxed">
                    Publish schedules, verify QR passes at check-in, and issue verifiable attendance certificates.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--surface-rule-soft)]">
                  <Link
                    to="/register?role=ORGANIZER"
                    className="raster-btn-primary px-5 py-2.5 text-sm"
                  >
                    <span>Host an Event</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/usn"
                    className="raster-btn-secondary px-4 py-2.5 text-sm"
                  >
                    USN
                  </Link>
                </div>
              </div>

              <div className="col-span-4 sm:col-span-8 lg:col-span-7 surface-card p-6 sm:p-8 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold">Campus Pass Preview</h3>
                  <span className="font-mono text-xs surface-muted">Canvas Export</span>
                </div>
                <BadgeCanvas />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer data-surface="ink" className="surface-section py-8">
        <div className="raster-container flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-4">
            <span className="font-display font-extrabold tracking-tight">{SITE_DATA.brand}</span>
            <span className="font-mono text-xs surface-muted tabular-nums">
              © {new Date().getFullYear()}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <Link to="/events" className="hover:text-[#e9ff32] step-transition">
              Events
            </Link>
            <Link to="/events?view=calendar" className="hover:text-[#e9ff32] step-transition">
              Calendar
            </Link>
            <Link to="/usn" className="hover:text-[#e9ff32] step-transition">
              USN
            </Link>
            <Link to="/login" className="hover:text-[#e9ff32] step-transition">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
