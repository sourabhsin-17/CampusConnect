import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { apiRequest } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [responseInfo, setResponseInfo] = useState<{
    message: string;
    devModeNotice?: string;
    devResetPath?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest<{
        message: string;
        devModeNotice?: string;
        devResetPath?: string;
      }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setResponseInfo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md surface-card p-8">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Reset your password</h1>
          <p className="text-sm surface-muted mt-1.5">
            Enter your university email address to generate a password reset link.
          </p>

          {error ? (
            <div className="mt-5">
              <FeedbackBanner type="error" message={error} />
            </div>
          ) : null}

          {responseInfo ? (
            <div className="mt-5 space-y-3">
              <FeedbackBanner type="success" message={responseInfo.message} />
              {responseInfo.devResetPath ? (
                <div className="bg-[#dff044]/35 border border-[var(--surface-rule)] p-4 text-xs space-y-2">
                  <p className="font-semibold">Local Development Reset Workflow</p>
                  <p className="surface-muted">{responseInfo.devModeNotice}</p>
                  <Link
                    to={responseInfo.devResetPath}
                    className="inline-block font-semibold underline underline-offset-4"
                  >
                    Open Password Reset Form →
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@campus.edu"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full raster-btn-primary py-2.5 px-4 text-sm disabled:opacity-50"
            >
              {submitting ? 'Generating Reset Link...' : 'Request Password Reset'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm surface-muted">
            <Link to="/login" className="font-semibold text-[var(--surface-fg)] underline underline-offset-4">
              Back to sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
