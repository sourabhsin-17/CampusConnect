import { Award, CheckCircle2, Search, XCircle } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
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
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/90 to-sky-100/80 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-12 space-y-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-xs">
          <div className="flex items-center gap-2.5 text-indigo-600">
            <Award className="w-5 h-5" />
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Verify Certificate
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter a certificate ID to confirm attendance.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="CERT-2026-XXXXXXXXXX"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap transition-colors"
            >
              {loading ? 'Checking...' : 'Verify'}
            </button>
          </form>
        </div>

        {error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-3 text-sm text-rose-900">
            <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {cert ? (
          <div className="bg-white border border-emerald-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Verified Certificate</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
              <div>
                <p className="text-xs text-slate-500">Recipient</p>
                <p className="font-semibold text-slate-900 mt-0.5">{cert.student.fullName}</p>
                {cert.student.studentProfile?.universityId ? (
                  <p className="font-mono text-xs text-slate-500">
                    {cert.student.studentProfile.universityId}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-xs text-slate-500">Certificate ID</p>
                <p className="font-mono font-semibold text-indigo-600 mt-0.5">
                  {cert.certificateCode}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Event Completed</p>
                <p className="font-semibold text-slate-900 mt-0.5">{cert.event.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {cert.event.organizer.organizerProfile?.organizationName ||
                    cert.event.organizer.fullName}{' '}
                  · {cert.event.venue}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Attendance Verified</p>
                <p className="text-slate-900 mt-0.5 tabular-nums">
                  {formatDateOnly(cert.attendance.checkedInAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Date Issued</p>
                <p className="text-slate-900 mt-0.5 tabular-nums">
                  {formatDateOnly(cert.issuedAt)}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
