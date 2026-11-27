import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Navbar } from '../../components/layout/Navbar';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { useAuth } from '../../context/AuthContext';
import { getDashboardHomeForRole } from '../../lib/format';

const SHOW_DEMO_ACCOUNTS =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError('');
    try {
      const user = await login(values.email, values.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || getDashboardHomeForRole(user.role), { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100/75 via-indigo-100/60 to-rose-100/55 flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="bg-white/85 backdrop-blur-sm border border-slate-200/70 rounded-2xl p-8 shadow-sm">
            <h1 className="font-display text-2xl font-bold text-slate-900">Sign in</h1>
            <p className="text-sm text-slate-500 mt-1">
              Access your student, organizer, or admin workspace.
            </p>

            {serverError ? (
              <div className="mt-5">
                <FeedbackBanner type="error" message={serverError} />
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  University Email
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  placeholder="name@campus.edu"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                {errors.email ? (
                  <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
                ) : null}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-slate-700">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-indigo-700 hover:text-indigo-900"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                {errors.password ? (
                  <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-gradient-to-r from-indigo-500/90 to-sky-600/85 rounded-xl hover:from-indigo-600/90 hover:to-sky-700/85 disabled:opacity-50 transition-all"
              >
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New to CampusConnect?{' '}
              <Link to="/register" className="font-semibold text-indigo-700 hover:text-indigo-900">
                Create an account
              </Link>
            </p>
          </div>

          {SHOW_DEMO_ACCOUNTS ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-700">
                Sample Development Accounts (Click to Autofill)
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('alex.rivera@campus.edu', 'Student@123')}
                  className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors text-xs"
                >
                  <span className="font-semibold text-slate-900">Student:</span>{' '}
                  <span className="font-mono text-slate-600">alex.rivera@campus.edu</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('elena.vance@campus.edu', 'Organizer@123')}
                  className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors text-xs"
                >
                  <span className="font-semibold text-slate-900">Organizer:</span>{' '}
                  <span className="font-mono text-slate-600">elena.vance@campus.edu</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@campusconnect.edu', 'Admin@123')}
                  className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors text-xs"
                >
                  <span className="font-semibold text-slate-900">Administrator:</span>{' '}
                  <span className="font-mono text-slate-600">admin@campusconnect.edu</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
