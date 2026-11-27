import {
  Award,
  BarChart3,
  Bell,
  CalendarDays,
  CheckSquare,
  Compass,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  ScrollText,
  Settings,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

export function DashboardLayout({
  title,
  breadcrumb,
  actions,
  children,
}: {
  title: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout, unreadNotifications } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const studentNav: NavItem[] = [
    { label: 'Overview', to: '/student', icon: LayoutDashboard, end: true },
    { label: 'Explore Events', to: '/events', icon: Compass },
    { label: 'My Registrations', to: '/student/registrations', icon: CalendarDays },
    { label: 'Digital Tickets', to: '/student/tickets', icon: QrCode },
    { label: 'Certificates', to: '/student/certificates', icon: Award },
  ];

  const organizerNav: NavItem[] = [
    { label: 'Overview', to: '/organizer', icon: LayoutDashboard, end: true },
    { label: 'Manage Events', to: '/organizer/events', icon: CalendarDays, end: true },
    { label: 'Create Event', to: '/organizer/events/new', icon: PlusCircle },
    { label: 'Public Catalog', to: '/events', icon: Compass },
  ];

  const adminNav: NavItem[] = [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Event Approvals', to: '/admin/approvals', icon: CheckSquare },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'Categories', to: '/admin/categories', icon: FolderTree },
    { label: 'Reports & CSV', to: '/admin/reports', icon: BarChart3 },
    { label: 'Activity Logs', to: '/admin/logs', icon: ScrollText },
    { label: 'Platform Settings', to: '/admin/settings', icon: Settings },
  ];

  const sharedNav: NavItem[] = [
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Profile', to: '/profile', icon: UserIcon },
    { label: 'Settings', to: '/settings', icon: FileText },
  ];

  const roleNav =
    user?.role === 'ADMIN' ? adminNav : user?.role === 'ORGANIZER' ? organizerNav : studentNav;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderLinks = (items: NavItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`
          }
        >
          <span className="flex items-center gap-3 min-w-0">
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </span>
          {item.to === '/notifications' && unreadNotifications > 0 ? (
            <span className="font-mono tabular-nums text-xs font-semibold text-indigo-700">
              {unreadNotifications}
            </span>
          ) : null}
        </NavLink>
      );
    });

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50/90 via-indigo-50/65 to-teal-50/55 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-gradient-to-b from-white/95 via-white/90 to-indigo-50/45 border-r border-indigo-200/50 no-print">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900">
            CampusConnect
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          <div>
            <p className="px-3 mb-2 text-xs font-medium text-slate-400">
              {user?.role === 'ADMIN'
                ? 'Administration'
                : user?.role === 'ORGANIZER'
                  ? 'Organizer Workspace'
                  : 'Student Workspace'}
            </p>
            <nav className="space-y-1">{renderLinks(roleNav)}</nav>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <p className="px-3 mb-2 text-xs font-medium text-slate-400">Account</p>
            <nav className="space-y-1">{renderLinks(sharedNav)}</nav>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200">
          <div className="mb-3 px-2">
            <p className="text-sm font-medium text-slate-900 truncate">{user?.fullName}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="font-display text-lg font-bold tracking-tight text-slate-900"
              >
                CampusConnect
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
              <nav className="space-y-1">{renderLinks(roleNav)}</nav>
              <div className="pt-4 border-t border-slate-200">
                <nav className="space-y-1">{renderLinks(sharedNav)}</nav>
              </div>
            </div>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {breadcrumb ? (
                <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              ) : null}
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-700 text-white text-[10px] font-mono tabular-nums flex items-center justify-center">
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              ) : null}
            </Link>
            {actions}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
