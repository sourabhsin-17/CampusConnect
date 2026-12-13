import { Award, CheckCircle2, Search, XCircle } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { BitmapGlyphText } from '../../components/raster/BitmapGlyphText';
import { apiRequest } from '../../lib/api';
import { formatDateOnly } from '../../lib/format';

interface VerifiedCert {
  certificateCode: string;
  issuedAt: string;
  student: {
    fullName: string;
    studentProfile?: { universityId?: string | null; department?: string | null } | null;
  };
  event: {
    title: string;
    startTime: string;
    venue: string;
    organizer: {
      fullName: string;
      organizerProfile?: { organizationName: string } | null;
    };
  };
  attendance: { checkedInAt: string };
}

export default function CertificateVerifyPage() {
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [loading, setLoading] = useState(false);
  const [cert, setCert] = useState<VerifiedCert | null>(null);
  const [error, setError] = useState('');

  const verifyCode = useCallback(async (targetCode: string) => {
    if (!targetCode.trim()) return;
    setLoading(true);
    setError('');
    setCert(null);
    try {
      const data = await apiRequest<VerifiedCert>(
        `/api/certificates/verify/${encodeURIComponent(targetCode.trim())}`
      );
      setCert(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Certificate not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = searchParams.get('code');
    if (initial) {
      verifyCode(initial);
    }
  }, [searchParams, verifyCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyCode(code);
  };

  return (
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-12 space-y-6">
        <div className="surface-card p-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5" />
              <h1 className="font-display text-2xl font-extrabold tracking-tight">
                Verify Certificate
              </h1>
            </div>
            <BitmapGlyphText text="CERT" pixelSize={3} gap={1} />
          </div>
          <p className="mt-2 text-sm surface-muted">
            Enter a certificate ID to confirm verified event attendance.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 surface-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="CERT-2026-XXXXXXXXXX"
                className="raster-input w-full pl-10 pr-4 py-2.5 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="raster-btn-primary px-5 py-2.5 text-sm disabled:opacity-50"
            >
              {loading ? 'Checking...' : 'Verify'}
            </button>
          </form>
        </div>

        {error ? (
          <div className="surface-card p-5 flex items-start gap-3 text-sm text-[#ff3d00]">
            <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {cert ? (
          <div data-surface="ink" className="surface-section border border-[#101010] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#e9ff32] font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Verified Certificate</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--surface-rule)] text-sm">
              <div>
                <p className="font-mono text-xs surface-muted">Recipient</p>
                <p className="font-semibold mt-0.5">{cert.student.fullName}</p>
                {cert.student.studentProfile?.universityId ? (
                  <p className="font-mono text-xs surface-muted">
                    {cert.student.studentProfile.universityId}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="font-mono text-xs surface-muted">Certificate ID</p>
                <p className="font-mono font-semibold text-[#e9ff32] mt-0.5">
                  {cert.certificateCode}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="font-mono text-xs surface-muted">Event Completed</p>
                <p className="font-semibold mt-0.5">{cert.event.title}</p>
                <p className="text-xs surface-muted mt-0.5">
                  {cert.event.organizer.organizerProfile?.organizationName ||
                    cert.event.organizer.fullName}{' '}
                  · {cert.event.venue}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs surface-muted">Attendance Verified</p>
                <p className="font-mono mt-0.5 tabular-nums">
                  {formatDateOnly(cert.attendance.checkedInAt)}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs surface-muted">Date Issued</p>
                <p className="font-mono mt-0.5 tabular-nums">{formatDateOnly(cert.issuedAt)}</p>
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
