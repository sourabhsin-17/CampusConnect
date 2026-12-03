import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDashboardHomeForRole } from '../../lib/format';

export function Navbar() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const primaryHref = user ? getDashboardHomeForRole(user.role) : '/login';
  const primaryLabel = user ? 'Dashboard' : 'Sign In';

  const isCalendarActive =
    location.pathname === '/events' &&
    new URLSearchParams(location.search).get('view') === 'calendar';
  const isEventsActive =
    (location.pathname === '/events' || location.pathname.startsWith('/events/')) &&
    !isCalendarActive;
  const isVerifyActive = location.pathname === '/verify-certificate';

  const handleSectionClick = (sectionId: string) => {
    setMobileOpen(false);
    if (isLanding) {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/70 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            if (isLanding) {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          CampusConnect
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link
            to="/events"
            className={`hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 ${
              isEventsActive ? 'text-indigo-600 font-semibold' : ''
            }`}
          >
            Events
          </Link>
          <Link
            to="/events?view=calendar"
            className={`hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 ${
              isCalendarActive ? 'text-indigo-600 font-semibold' : ''
            }`}
          >
            Calendar
          </Link>
          <Link
            to="/#categories"
            onClick={() => handleSectionClick('categories')}
            className={`hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 ${
              isLanding && location.hash === '#categories' ? 'text-indigo-600 font-semibold' : ''
            }`}
          >
            Categories
          </Link>
          <Link
            to="/verify-certificate"
            className={`hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 ${
              isVerifyActive ? 'text-indigo-600 font-semibold' : ''
            }`}
          >
            Verify Certificate
          </Link>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={primaryHref}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            {primaryLabel}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="md:hidden border-t border-slate-200/70 bg-white/95 backdrop-blur-md px-4 py-4 space-y-3">
          <Link
            to="/events"
            onClick={() => setMobileOpen(false)}
            className={`block py-2 text-sm font-medium ${
              isEventsActive ? 'text-indigo-600 font-semibold' : 'text-slate-700'
            }`}
          >
            Events
          </Link>
          <Link
            to="/events?view=calendar"
            onClick={() => setMobileOpen(false)}
            className={`block py-2 text-sm font-medium ${
              isCalendarActive ? 'text-indigo-600 font-semibold' : 'text-slate-700'
            }`}
          >
            Calendar
          </Link>
          <Link
            to="/#categories"
            onClick={() => handleSectionClick('categories')}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            Categories
          </Link>
          <Link
            to="/verify-certificate"
            onClick={() => setMobileOpen(false)}
            className={`block py-2 text-sm font-medium ${
              isVerifyActive ? 'text-indigo-600 font-semibold' : 'text-slate-700'
            }`}
          >
            Verify Certificate
          </Link>
          <Link
            to={primaryHref}
            onClick={() => setMobileOpen(false)}
            className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg"
          >
            {primaryLabel}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
