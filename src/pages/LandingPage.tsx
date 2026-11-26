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
    q: 'How do students receive their digital event ticket?',
    a: 'As soon as you register for an approved campus event, CampusConnect generates a unique opaque QR ticket tied to your account. You can open, download, or print your pass directly from your Digital Tickets page.',
  },
  {
    q: 'How are participation certificates issued?',
    a: 'Certificates are generated strictly after an organizer verifies your attendance at the event via QR scan or roster check-in. Once verified, your PDF certificate with a unique verification code appears in your Certificates tab.',
  },
  {
    q: 'Do organizer events require administrator approval before going live?',
    a: 'Yes. Organizers draft events and submit them for review. Campus administrators verify venue details, scheduling, and guidelines before approving events for public student registration.',
  },
  {
    q: 'Can organizers export participant lists and track attendance?',
    a: 'Yes. Every organizer dashboard includes live registration counts, QR check-in scanning, manual attendance controls, and one-click CSV exports of registered participants.',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      'Before CampusConnect, our robotics hackathon relied on three separate spreadsheets for RSVPs, check-in, and certificates. Last semester we checked in 118 students in 20 minutes using the QR scanner.',
    name: 'Elena Vance',
    role: 'President, ACM & Robotics Engineering Society (Sample Story)',
  },
  {
    quote:
      'Having every approved department seminar, digital pass, and downloadable participation certificate in one dashboard saved me hours when assembling my internship portfolio.',
    name: 'Alex Rivera',
    role: 'Junior, Computer Science Department (Sample Story)',
  },
  {
    quote:
      'The administrator approval queue and activity log give Student Affairs complete visibility into campus capacity and event compliance without email bottlenecks.',
    name: 'Dr. Catherine Mercer',
    role: 'Director of Student Programming (Sample Story)',
  },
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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-medium text-indigo-700">
                  Centralized University Event Operations
                </p>
                <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  Discover campus events, check in with QR passes, and verify every certificate.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  CampusConnect brings students, club organizers, and university administrators
                  into one structured workspace—from event approval and seat capacity control to
                  QR attendance verification and PDF certificates.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to="/events"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap"
                  >
                    <span>Explore Events</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    Get Started
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <PosterImage
                    src="/src/assets/images/hero_campus_quad_1795674670263.jpg"
                    alt="University students walking across the sunlit student union courtyard at golden hour"
                    aspectClassName="aspect-[16/9] lg:aspect-auto lg:h-full"
                  />
                </div>
              </div>
            </div>

            {/* Platform Statistics Strip */}
            <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {data ? data.stats.publishedEvents : '—'}
                </p>
                <p className="text-sm text-slate-600 mt-1">Approved Campus Events</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {data ? data.stats.activeStudents : '—'}
                </p>
                <p className="text-sm text-slate-600 mt-1">Enrolled Student Accounts</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {data ? data.stats.confirmedRegistrations : '—'}
                </p>
                <p className="text-sm text-slate-600 mt-1">Confirmed Registrations</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {data ? data.stats.certificatesIssued : '—'}
                </p>
                <p className="text-sm text-slate-600 mt-1">Verified Certificates Issued</p>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Upcoming Events */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Featured Upcoming Events
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-1.5">
                Approved campus workshops, hackathons, and symposia open for registration.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
            >
              <span>Browse all events</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-red-800">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadFeatured}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors self-start sm:self-auto whitespace-nowrap"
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
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              No upcoming published events yet. Check back soon or sign in as an organizer to submit an event.
            </div>
          )}
        </section>

        {/* Browse by Categories */}
        <section id="categories" className="scroll-mt-16 py-16 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Browse by Event Category
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2">
                Find opportunities tailored to your academic discipline, career goals, and campus interests.
              </p>
            </div>

            {error ? (
              <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-red-800">
                <span>Unable to load categories ({error}).</span>
                <button
                  type="button"
                  onClick={loadFeatured}
                  className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors self-start sm:self-auto whitespace-nowrap"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {(data?.categories || []).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/events?categoryId=${cat.id}`}
                    className="group p-6 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/50 hover:bg-white transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                          {cat.name}
                        </h3>
                        <span className="font-mono text-xs tabular-nums text-slate-500">
                          {cat.eventCount ?? 0} live
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {cat.description || 'Explore approved campus programming in this category.'}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                      <span>Filter events</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* How CampusConnect Works */}
        <section id="how-it-works" className="scroll-mt-16 py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              How CampusConnect Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              A complete operational lifecycle linking organizers, administrators, and students.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01. Event Submission & Review',
                body: 'Organizers create structured event proposals with capacity limits, deadlines, and posters, then submit them for administrator approval.',
              },
              {
                num: '02. Discovery & Registration',
                body: 'Students filter approved events by category, date, or open seats and reserve spots with transaction-safe capacity protection.',
              },
              {
                num: '03. QR Pass Check-In',
                body: 'Each registration issues an encrypted, single-use QR ticket verified on the server during check-in to prevent duplicate entry.',
              },
              {
                num: '04. Verified PDF Certificates',
                body: 'Verified attendance unlocks downloadable A4 PDF certificates stamped with a unique verification code.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{step.num}</h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits for Students & Organizers */}
        <section className="py-16 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="border border-slate-200 rounded-xl p-8 bg-slate-50/40">
                <p className="text-xs font-semibold text-indigo-700">For Students</p>
                <h3 className="mt-2 font-display text-2xl font-bold text-slate-900">
                  One workspace for campus discovery and credentials
                </h3>
                <ul className="mt-5 space-y-3 text-sm text-slate-600">
                  <li className="pb-3 border-b border-slate-200">
                    Search approved workshops, career panels, and hackathons with live seat counts.
                  </li>
                  <li className="pb-3 border-b border-slate-200">
                    Access printable QR passes immediately after confirming registration.
                  </li>
                  <li className="pb-3 border-b border-slate-200">
                    Receive real-time announcements on schedule updates or room changes.
                  </li>
                  <li>
                    Download verified PDF participation certificates after event check-in.
                  </li>
                </ul>
                <div className="mt-6">
                  <Link
                    to="/register?role=STUDENT"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors"
                  >
                    <span>Create Student Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-8 bg-slate-50/40">
                <p className="text-xs font-semibold text-blue-700">For Organizers & Faculty</p>
                <h3 className="mt-2 font-display text-2xl font-bold text-slate-900">
                  Streamlined approvals, check-in, and reporting
                </h3>
                <ul className="mt-5 space-y-3 text-sm text-slate-600">
                  <li className="pb-3 border-b border-slate-200">
                    Publish structured event pages with custom posters, eligibility rules, and deadlines.
                  </li>
                  <li className="pb-3 border-b border-slate-200">
                    Scan student QR tickets with webcam or image upload—or check in manually.
                  </li>
                  <li className="pb-3 border-b border-slate-200">
                    Broadcast targeted announcements directly to confirmed registrants.
                  </li>
                  <li>
                    Export participant rosters as CSV and monitor registration and attendance trends.
                  </li>
                </ul>
                <div className="mt-6">
                  <Link
                    to="/register?role=ORGANIZER"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <span>Register as Organizer</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials (Clearly Labeled Sample Content) */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Campus Feedback (Sample Stories)
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Illustrative sample testimonials demonstrating how student leaders, attendees, and
              administrators use CampusConnect workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <blockquote
                key={item.name}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
                <footer className="mt-5 pt-4 border-t border-slate-100">
                  <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 py-16 bg-white border-t border-slate-200">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-center">
              Frequently Asked Questions
            </h2>

            <div className="mt-8 divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <span className="text-sm font-semibold text-slate-900">{faq.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>
                    {isOpen ? (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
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

      {/* Quiet Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <p className="font-display text-lg font-bold text-white">CampusConnect</p>
            <p className="mt-2 text-sm text-slate-400 max-w-md">
              Centralized college event management for event discovery, digital QR ticketing,
              verified attendance tracking, and PDF participation certificates.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Platform</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link to="/verify-certificate" className="hover:text-white transition-colors">
                  Verify Certificate
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Get Started</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/register?role=STUDENT" className="hover:text-white transition-colors">
                  Student Sign Up
                </Link>
              </li>
              <li>
                <Link to="/register?role=ORGANIZER" className="hover:text-white transition-colors">
                  Organizer Sign Up
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-white transition-colors">
                  Password Recovery
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} CampusConnect. All rights reserved.</span>
          <span>Built for university student affairs, organizers, and students.</span>
        </div>
      </footer>
    </div>
  );
}
