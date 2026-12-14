import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { apiDownloadFile, apiRequest } from '../../lib/api';

interface ReportSummary {
  usersByRole: { role: string; _count: { _all: number } }[];
  eventsByStatus: { approvalStatus: string; _count: { _all: number } }[];
  totalRegistrations: number;
  totalAttendances: number;
  totalCertificates: number;
}

export default function AdminReportsPage() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<ReportSummary>('/api/reports/summary')
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load reports.'));
  }, []);

  const exportReport = async (type: 'users' | 'events' | 'registrations' | 'attendance') => {
    setDownloading(type);
    setError('');
    try {
      await apiDownloadFile(`/api/reports/export/${type}`, `campusconnect-${type}-report.csv`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setDownloading(null);
    }
  };

  const reportCards: {
    type: 'users' | 'events' | 'registrations' | 'attendance';
    title: string;
    description: string;
  }[] = [
    {
      type: 'users',
      title: 'User Accounts Report',
      description: 'Export all Student, Organizer, and Administrator accounts with affiliation and active status.',
    },
    {
      type: 'events',
      title: 'Campus Events Report',
      description: 'Export full event catalog metrics including capacity, registration totals, attendance, and approval states.',
    },
    {
      type: 'registrations',
      title: 'Registrations Ledger',
      description: 'Export every student event registration paired with digital ticket codes and statuses.',
    },
    {
      type: 'attendance',
      title: 'Verified Attendance & Certificates',
      description: 'Export check-in timestamps, verification methods, and issued certificate codes.',
    },
  ];

  return (
    <DashboardLayout title="Platform Reports & CSV Exports" breadcrumb="Administration / Reports">
      <div className="space-y-6">
        {error ? <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} /> : null}

        {summary ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Confirmed Registrations</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {summary.totalRegistrations}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Verified Check-Ins</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {summary.totalAttendances}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Issued Certificates</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {summary.totalCertificates}
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reportCards.map((card) => (
            <div
              key={card.type}
              className="surface-card p-6 flex flex-col justify-between"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {card.description}
                </p>
              </div>
              <div className="mt-5">
                <button
                  type="button"
                  disabled={downloading === card.type}
                  onClick={() => exportReport(card.type)}
                  className="raster-btn-primary px-4 py-2 text-sm disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>{downloading === card.type ? 'Exporting...' : 'Download CSV'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
