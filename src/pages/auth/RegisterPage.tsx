import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Navbar } from '../../components/layout/Navbar';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { useAuth } from '../../context/AuthContext';
import { getDashboardHomeForRole } from '../../lib/format';

const registerSchema = z
  .object({
    role: z.enum(['STUDENT', 'ORGANIZER']),
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    universityId: z.string().trim().optional(),
    department: z.string().trim().optional(),
    academicYear: z.string().trim().optional(),
    organizationName: z.string().trim().optional(),
    designation: z.string().trim().optional(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine(
    (v) => v.role !== 'ORGANIZER' || (v.organizationName && v.organizationName.trim().length >= 2),
    {
      message: 'Organization or Club name is required for organizer accounts',
      path: ['organizationName'],
    }
  );

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') === 'ORGANIZER' ? 'ORGANIZER' : 'STUDENT';
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: defaultRole,
      academicYear: 'Junior (Year 3)',
    },
  });

  const activeRole = watch('role');

  const onSubmit = async (values: RegisterForm) => {
    setServerError('');
    try {
      const user = await registerAccount({
        role: values.role,
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        universityId: values.universityId || undefined,
        department: values.department || undefined,
        academicYear: values.academicYear || undefined,
        organizationName: values.organizationName || undefined,
        designation: values.designation || undefined,
      });
      navigate(getDashboardHomeForRole(user.role), { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100/75 via-indigo-100/60 to-teal-100/55 flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg bg-white/85 backdrop-blur-sm border border-slate-200/70 rounded-2xl p-8 shadow-sm">
          <h1 className="font-display text-2xl font-bold text-slate-900">Create account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Choose a Student or Organizer account to get started.
          </p>

          {/* Segmented Role Selector */}
          <div className="mt-6 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setValue('role', 'STUDENT')}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                activeRole === 'STUDENT'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Student Account
            </button>
            <button
              type="button"
              onClick={() => setValue('role', 'ORGANIZER')}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                activeRole === 'ORGANIZER'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Organizer Account
            </button>
          </div>

          {serverError ? (
            <div className="mt-5">
              <FeedbackBanner type="error" message={serverError} />
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                {...register('fullName')}
                placeholder="Jordan Taylor"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              {errors.fullName ? (
                <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>
              ) : null}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                University Email
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="jordan@campus.edu"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              {errors.email ? (
                <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
              ) : null}
            </div>

            {activeRole === 'STUDENT' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    University ID (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('universityId')}
                    placeholder="STU-2026-2041"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Academic Year
                  </label>
                  <select
                    {...register('academicYear')}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  >
                    <option value="Freshman (Year 1)">Freshman (Year 1)</option>
                    <option value="Sophomore (Year 2)">Sophomore (Year 2)</option>
                    <option value="Junior (Year 3)">Junior (Year 3)</option>
                    <option value="Senior (Year 4)">Senior (Year 4)</option>
                    <option value="Graduate">Graduate</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Club / Organization Name
                  </label>
                  <input
                    type="text"
                    {...register('organizationName')}
                    placeholder="Robotics & AI Society"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                  {errors.organizationName ? (
                    <p className="text-xs text-red-600 mt-1">{errors.organizationName.message}</p>
                  ) : null}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Your Role / Title
                  </label>
                  <input
                    type="text"
                    {...register('designation')}
                    placeholder="Event Coordinator"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Department</label>
              <input
                type="text"
                {...register('department')}
                placeholder="Computer Science & Engineering"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                <input
                  type="password"
                  {...register('password')}
                  placeholder="Min. 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                {errors.password ? (
                  <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
                ) : null}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  {...register('confirmPassword')}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                {errors.confirmPassword ? (
                  <p className="text-xs text-red-600 mt-1">{errors.confirmPassword.message}</p>
                ) : null}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-gradient-to-r from-indigo-500/90 to-sky-600/85 rounded-xl hover:from-indigo-600/90 hover:to-sky-700/85 disabled:opacity-50 transition-all"
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-indigo-700 hover:text-indigo-900">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
