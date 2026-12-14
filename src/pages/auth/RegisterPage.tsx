import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Navbar } from '../../components/layout/Navbar';
import { BitmapGlyphText } from '../../components/raster/BitmapGlyphText';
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
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg surface-card p-8">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Create account</h1>
            <BitmapGlyphText text="NEW" pixelSize={3} gap={1} />
          </div>

          {/* Segmented Role Selector */}
          <div className="mt-5 grid grid-cols-2 border border-[var(--surface-rule)] bg-[#dce2ec] dark:bg-[#14171d]">
            <button
              type="button"
              onClick={() => setValue('role', 'STUDENT')}
              className={`py-2 text-sm font-semibold step-transition ${
                activeRole === 'STUDENT'
                  ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                  : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#eef2f8] dark:hover:bg-[#232936]'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setValue('role', 'ORGANIZER')}
              className={`py-2 text-sm font-semibold border-l border-[var(--surface-rule)] step-transition ${
                activeRole === 'ORGANIZER'
                  ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                  : 'text-[#101318] dark:text-[#ebeef4] hover:bg-[#eef2f8] dark:hover:bg-[#232936]'
              }`}
            >
              Organizer
            </button>
          </div>

          {serverError ? (
            <div className="mt-5">
              <FeedbackBanner type="error" message={serverError} />
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Full Name</label>
              <input
                type="text"
                {...register('fullName')}
                placeholder="Jordan Taylor"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              />
              {errors.fullName ? (
                <p className="text-xs text-[#ff3d00] mt-1">{errors.fullName.message}</p>
              ) : null}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">University Email</label>
              <input
                type="email"
                {...register('email')}
                placeholder="jordan@campus.edu"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              />
              {errors.email ? (
                <p className="text-xs text-[#ff3d00] mt-1">{errors.email.message}</p>
              ) : null}
            </div>

            {activeRole === 'STUDENT' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">
                    USN / Roll No. (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('universityId')}
                    placeholder="1BM22CS042"
                    className="raster-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Academic Year</label>
                  <select
                    {...register('academicYear')}
                    className="raster-input w-full px-3.5 py-2.5 text-sm"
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
                  <label className="block text-sm font-medium mb-1.5">
                    Club / Organization Name
                  </label>
                  <input
                    type="text"
                    {...register('organizationName')}
                    placeholder="Robotics & AI Society"
                    className="raster-input w-full px-3.5 py-2.5 text-sm"
                  />
                  {errors.organizationName ? (
                    <p className="text-xs text-[#ff3d00] mt-1">
                      {errors.organizationName.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Your Role / Title</label>
                  <input
                    type="text"
                    {...register('designation')}
                    placeholder="Event Coordinator"
                    className="raster-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5">Department</label>
              <input
                type="text"
                {...register('department')}
                placeholder="Computer Science & Engineering"
                className="raster-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Password</label>
                <input
                  type="password"
                  {...register('password')}
                  placeholder="Min. 8 characters"
                  className="raster-input w-full px-3.5 py-2.5 text-sm"
                />
                {errors.password ? (
                  <p className="text-xs text-[#ff3d00] mt-1">{errors.password.message}</p>
                ) : null}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Confirm Password</label>
                <input
                  type="password"
                  {...register('confirmPassword')}
                  placeholder="Re-enter password"
                  className="raster-input w-full px-3.5 py-2.5 text-sm"
                />
                {errors.confirmPassword ? (
                  <p className="text-xs text-[#ff3d00] mt-1">
                    {errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full raster-btn-primary py-2.5 px-4 text-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm surface-muted">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[var(--surface-fg)] underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
