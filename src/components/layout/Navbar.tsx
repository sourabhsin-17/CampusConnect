import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { SITE_DATA } from '../../data/siteData';
import { getDashboardHomeForRole } from '../../lib/format';

export function Navbar() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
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

  const renderThemeSwitch = () => (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center border border-[var(--surface-rule)] bg-[#1d222b]"
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono whitespace-nowrap shrink-0 step-transition ${
          theme === 'light'
            ? 'bg-[#dff044] text-[#101318] font-semibold'
            : 'text-[#a4acb9] hover:text-[#ebeef4]'
        }`}
      >
        <Sun className="w-3 h-3" />
        <span>Light</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono border-l border-[var(--surface-rule)] whitespace-nowrap shrink-0 step-transition ${
          theme === 'dark'
            ? 'bg-[#dff044] text-[#101318] font-semibold'
            : 'text-[#a4acb9] hover:text-[#ebeef4]'
        }`}
      >
        <Moon className="w-3 h-3" />
        <span>Dark</span>
      </button>
    </div>
  );

  return (
    <header
      data-surface="ink"
      className="surface-section sticky top-0 z-40 border-b border-[var(--surface-rule)] no-print"
    >
      <div className="raster-container py-2 min-h-[4.5rem] flex items-center justify-between gap-8">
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
                    ? 'text-[#dff044] border-[#dff044] font-semibold'
                    : 'border-transparent hover:text-[var(--surface-fg)] hover:border-[var(--surface-rule)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <div className="flex items-center gap-2">
            <Link
              to={primaryHref}
              className="hidden md:inline-flex raster-btn-primary px-4 py-1.5 text-sm"
            >
              {primaryLabel}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-1.5 border border-[var(--surface-rule)] text-[var(--surface-fg)] hover:bg-[#1d222b] step-transition"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
          {renderThemeSwitch()}
        </div>
      </div>

      {mobileOpen ? (
        <div
          data-surface="ink"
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
                  active ? 'font-bold text-[#dff044]' : 'font-medium text-[var(--surface-muted)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 space-y-2">
            <Link
              to={primaryHref}
              onClick={() => setMobileOpen(false)}
              className="w-full raster-btn-primary px-4 py-2.5 text-sm"
            >
              {primaryLabel}
            </Link>
            <div className="flex items-center justify-end">{renderThemeSwitch()}</div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
