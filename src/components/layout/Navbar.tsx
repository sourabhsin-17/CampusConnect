import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SITE_DATA } from '../../data/siteData';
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
  const isVerifyActive =
    location.pathname === '/usn' || location.pathname === '/verify-certificate';

  const handleSectionClick = (sectionId: string) => {
    setMobileOpen(false);
    if (isLanding) {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const isLinkActive = (to: string) => {
    if (to === '/events') return isEventsActive;
    if (to === '/events?view=calendar') return isCalendarActive;
    if (to === '/#categories') return isLanding && location.hash === '#categories';
    if (to === '/usn' || to === '/verify-certificate') return isVerifyActive;
    return false;
  };

  return (
    <header
      data-surface="paper"
      className="surface-section sticky top-0 z-40 border-b border-[var(--surface-rule)] no-print"
    >
      <div className="raster-container h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            if (isLanding) {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="font-display text-lg font-extrabold tracking-tight text-[var(--surface-fg)] whitespace-nowrap shrink-0"
        >
          {SITE_DATA.brand}
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--surface-muted)]">
          {SITE_DATA.navLinks.map((item) => {
            const active = isLinkActive(item.to);
            const isHash = item.to.startsWith('/#');
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={isHash ? () => handleSectionClick(item.to.slice(2)) : undefined}
                className={`py-1 whitespace-nowrap shrink-0 step-transition border-b-2 ${
                  active
                    ? 'text-[var(--surface-fg)] border-[var(--surface-fg)] font-semibold'
                    : 'border-transparent hover:text-[var(--surface-fg)] hover:border-[var(--surface-rule-soft)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Link to={primaryHref} className="hidden md:inline-flex raster-btn-primary px-4 py-2 text-sm">
            {primaryLabel}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 border border-[var(--surface-rule)] text-[var(--surface-fg)] hover:bg-white step-transition"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div
          data-surface="paper"
          className="surface-section md:hidden border-t border-[var(--surface-rule)] px-4 py-4 space-y-2"
        >
          {SITE_DATA.navLinks.map((item) => {
            const active = isLinkActive(item.to);
            const isHash = item.to.startsWith('/#');
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (isHash) {
                    handleSectionClick(item.to.slice(2));
                  } else {
                    setMobileOpen(false);
                  }
                }}
                className={`block py-2 px-2 text-sm border-b border-[var(--surface-rule-soft)] ${
                  active ? 'font-bold text-[var(--surface-fg)]' : 'font-medium text-[var(--surface-muted)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            to={primaryHref}
            onClick={() => setMobileOpen(false)}
            className="mt-3 w-full raster-btn-primary px-4 py-2.5 text-sm"
          >
            {primaryLabel}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
