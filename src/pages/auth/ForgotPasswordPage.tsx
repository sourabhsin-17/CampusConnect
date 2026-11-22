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
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">Reset your password</h1>
          <p className="text-sm text-slate-600 mt-1.5">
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
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-xs text-amber-900 space-y-2">
                  <p className="font-semibold">Local Development Reset Workflow</p>
                  <p>{responseInfo.devModeNotice}</p>
                  <Link
                    to={responseInfo.devResetPath}
                    className="inline-block font-semibold text-indigo-700 underline"
                  >
                    Open Password Reset Form →
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@campus.edu"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 disabled:opacity-50"
            >
              {submitting ? 'Generating Reset Link...' : 'Request Password Reset'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            <Link to="/login" className="font-medium text-indigo-700 hover:text-indigo-900">
              Back to sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
