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
  const primaryLabel = user ? 'Open Dashboard' : 'Sign In';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          CampusConnect
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link
            to="/events"
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            Events
          </Link>
          <a
            href={isLanding ? '#categories' : '/#categories'}
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            Categories
          </a>
          <a
            href={isLanding ? '#how-it-works' : '/#how-it-works'}
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          <Link
            to="/verify-certificate"
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            Verify Certificate
          </Link>
          <a
            href={isLanding ? '#faq' : '/#faq'}
            className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={primaryHref}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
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
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <Link
            to="/events"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            Events
          </Link>
          <a
            href={isLanding ? '#categories' : '/#categories'}
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            Categories
          </a>
          <a
            href={isLanding ? '#how-it-works' : '/#how-it-works'}
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            How It Works
          </a>
          <Link
            to="/verify-certificate"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            Verify Certificate
          </Link>
          <a
            href={isLanding ? '#faq' : '/#faq'}
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            FAQ
          </a>
          <Link
            to={primaryHref}
            onClick={() => setMobileOpen(false)}
            className="block w-full text-center px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 rounded-lg"
          >
            {primaryLabel}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
