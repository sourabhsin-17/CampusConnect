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

interface LookupResponse {
  matchedBy: 'usn' | 'certificate';
  query: string;
  student: {
    fullName: string;
    universityId: string | null;
    department: string | null;
  };
  certificates: VerifiedCert[];
}

export default function CertificateVerifyPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('usn') || searchParams.get('code') || '';
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [error, setError] = useState('');

  const runLookup = useCallback(async (target: string) => {
    if (!target.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await apiRequest<LookupResponse>(
        `/api/certificates/lookup/${encodeURIComponent(target.trim())}`
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No matching USN or certificate found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const param = searchParams.get('usn') || searchParams.get('code');
    if (param) {
      setQuery(param);
      runLookup(param);
    }
  }, [searchParams, runLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(query);
  };

  return (
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-12 space-y-6">
        <div className="surface-card p-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5" />
              <h1 className="font-display text-2xl font-extrabold tracking-tight">USN</h1>
            </div>
            <BitmapGlyphText text="USN" pixelSize={3} gap={1} />
          </div>
          <p className="mt-2 text-sm surface-muted">
            Enter a student USN (Roll No.) or certificate ID to verify attendance and records.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 surface-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="USN (e.g. STU-2026-1042) or CERT-2026-..."
                className="raster-input w-full pl-10 pr-4 py-2.5 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="raster-btn-primary px-5 py-2.5 text-sm disabled:opacity-50"
            >
              {loading ? 'Checking...' : 'Lookup'}
            </button>
          </form>
        </div>

        {error ? (
          <div className="surface-card p-5 flex items-start gap-3 text-sm text-[#ff3d00]">
            <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {result ? (
          <div className="space-y-4">
            <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs surface-muted">Student Name</p>
                <p className="font-display text-lg font-bold mt-0.5">{result.student.fullName}</p>
                {result.student.department ? (
                  <p className="text-xs surface-muted mt-0.5">{result.student.department}</p>
                ) : null}
              </div>
              <div className="text-left sm:text-right">
                <p className="font-mono text-xs surface-muted">USN (Roll No.)</p>
                <p className="font-mono font-bold text-sm mt-0.5">
                  {result.student.universityId || 'Not assigned'}
                </p>
              </div>
            </div>

            {result.certificates.length === 0 ? (
              <div className="surface-card p-6 text-sm surface-muted">
                Student USN found, with no participation certificates issued yet.
              </div>
            ) : (
              result.certificates.map((cert) => (
                <div
                  key={cert.certificateCode}
                  data-surface="ink"
                  className="surface-section border border-[#101010] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[#e9ff32] font-semibold text-sm">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Verified Record</span>
                    </div>
                    <span className="font-mono text-xs text-[#e9ff32]">
                      {cert.certificateCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--surface-rule)] text-sm">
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
                      <p className="font-mono mt-0.5 tabular-nums">
                        {formatDateOnly(cert.issuedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
}
