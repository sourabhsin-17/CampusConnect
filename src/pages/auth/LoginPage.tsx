import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Navbar } from '../../components/layout/Navbar';
import { BitmapGlyphText } from '../../components/raster/BitmapGlyphText';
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
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="surface-card p-8">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-2xl font-extrabold tracking-tight">Sign in</h1>
              <BitmapGlyphText text="IN" pixelSize={3} gap={1} />
            </div>

            {serverError ? (
              <div className="mt-5">
                <FeedbackBanner type="error" message={serverError} />
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">University Email</label>
                <input
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  placeholder="name@campus.edu"
                  className="raster-input w-full px-3.5 py-2.5 text-sm"
                />
                {errors.email ? (
                  <p className="text-xs text-[#ff3d00] mt-1">{errors.email.message}</p>
                ) : null}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold underline underline-offset-4"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                  placeholder="Enter your password"
                  className="raster-input w-full px-3.5 py-2.5 text-sm"
                />
                {errors.password ? (
                  <p className="text-xs text-[#ff3d00] mt-1">{errors.password.message}</p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full raster-btn-primary py-2.5 px-4 text-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm surface-muted">
              New here?{' '}
              <Link to="/register" className="font-semibold text-[var(--surface-fg)] underline underline-offset-4">
                Create an account
              </Link>
            </p>
          </div>

          {SHOW_DEMO_ACCOUNTS ? (
            <div className="surface-card p-5">
              <p className="font-mono text-xs font-semibold">Demo accounts</p>
              <div className="mt-3 grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('alex.rivera@campus.edu', 'Student@123')}
                  className="text-left px-3 py-2 border border-[var(--surface-rule-soft)] hover:border-[#101010] hover:bg-[#e9ff32]/40 step-transition text-xs"
                >
                  <span className="font-semibold">Student:</span>{' '}
                  <span className="font-mono surface-muted">alex.rivera@campus.edu</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('elena.vance@campus.edu', 'Organizer@123')}
                  className="text-left px-3 py-2 border border-[var(--surface-rule-soft)] hover:border-[#101010] hover:bg-[#e9ff32]/40 step-transition text-xs"
                >
                  <span className="font-semibold">Organizer:</span>{' '}
                  <span className="font-mono surface-muted">elena.vance@campus.edu</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@campusconnect.edu', 'Admin@123')}
                  className="text-left px-3 py-2 border border-[var(--surface-rule-soft)] hover:border-[#101010] hover:bg-[#e9ff32]/40 step-transition text-xs"
                >
                  <span className="font-semibold">Administrator:</span>{' '}
                  <span className="font-mono surface-muted">admin@campusconnect.edu</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
