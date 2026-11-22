import { Award, Download, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState } from '../../components/ui/EmptyState';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { apiDownloadFile, apiRequest } from '../../lib/api';
import { formatDateOnly } from '../../lib/format';
import type { CertificateItem } from '../../types';

export default function MyCertificatesPage() {
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<CertificateItem[]>('/api/certificates/my')
      .then(setCertificates)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load certificates.'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = async (cert: CertificateItem) => {
    setDownloadingId(cert.id);
    setError('');
    try {
      await apiDownloadFile(
        `/api/certificates/${cert.id}/download`,
        `CampusConnect-${cert.certificateCode}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download certificate PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Participation Certificates"
      breadcrumb="Student Workspace / Certificates"
      actions={
        <Link
          to="/verify-certificate"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:text-indigo-900"
        >
          <span>Verify a Certificate ID</span>
          <ExternalLink className="w-4 h-4" />
        </Link>
      }
    >
      <div className="space-y-6">
        {error ? <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} /> : null}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : certificates.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No certificates earned yet"
            description="Certificates are automatically issued after an organizer verifies your attendance at an event."
            action={
              <Link
                to="/events"
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800"
              >
                Explore Events
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-700">
                      {cert.certificateCode}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      Issued {formatDateOnly(cert.issuedAt)}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-lg font-semibold text-slate-900">
                    {cert.event?.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {cert.event?.organizer?.organizerProfile?.organizationName ||
                      cert.event?.organizer?.fullName}{' '}
                    · {cert.event?.venue}
                  </p>
                  <p className="mt-2 text-xs text-emerald-700 font-medium">
                    Attendance verified{' '}
                    {cert.attendance?.checkedInAt
                      ? `on ${formatDateOnly(cert.attendance.checkedInAt)}`
                      : ''}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <Link
                    to={`/verify-certificate?code=${cert.certificateCode}`}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Public Verification Link
                  </Link>
                  <button
                    type="button"
                    disabled={downloadingId === cert.id}
                    onClick={() => handleDownload(cert)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 disabled:opacity-50 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadingId === cert.id ? 'Generating PDF...' : 'Download PDF'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
