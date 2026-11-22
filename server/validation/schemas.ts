import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  role: z.enum(['STUDENT', 'ORGANIZER']),
  universityId: z.string().trim().max(40).optional(),
  department: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().max(40).optional(),
  organizationName: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(100).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  universityId: z.string().trim().max(40).optional().nullable(),
  department: z.string().trim().max(100).optional().nullable(),
  academicYear: z.string().trim().max(40).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
  interests: z.string().trim().max(300).optional().nullable(),
  organizationName: z.string().trim().min(2).max(120).optional(),
  designation: z.string().trim().max(100).optional().nullable(),
  website: z
    .string()
    .trim()
    .max(200)
    .refine((val) => !val || /^https?:\/\//i.test(val), 'Website must start with http:// or https://')
    .optional()
    .nullable(),
  notifyEmail: z.boolean().optional(),
  notifyInApp: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(60),
  description: z.string().trim().max(250).optional().nullable(),
});

export const eventSchema = z
  .object({
    title: z.string().trim().min(4, 'Title must be at least 4 characters').max(150),
    description: z.string().trim().min(20, 'Description must be at least 20 characters').max(5000),
    categoryId: z.string().min(1, 'Category is required'),
    venue: z.string().trim().min(2, 'Venue is required').max(200),
    eventType: z.enum(['WORKSHOP', 'SEMINAR', 'HACKATHON', 'CULTURAL', 'SPORTS', 'CAREER', 'OTHER']),
    eligibility: z.string().trim().min(2).max(200).default('Open to all enrolled students'),
    startTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid start date/time'),
    endTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid end date/time'),
    registrationDeadline: z
      .string()
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid registration deadline'),
    capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(50000),
    posterUrl: z.string().trim().max(500).optional().nullable(),
  })
  .refine((data) => new Date(data.endTime) > new Date(data.startTime), {
    message: 'End time must be after start time',
    path: ['endTime'],
  })
  .refine((data) => new Date(data.registrationDeadline) <= new Date(data.startTime), {
    message: 'Registration deadline cannot be after event start time',
    path: ['registrationDeadline'],
  });

export const registrationCreateSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  notes: z.string().trim().max(300).optional(),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(2000),
});

export const approvalReviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED', 'CHANGES_REQUESTED']),
  reason: z.string().trim().max(500).optional(),
});

export const scanAttendanceSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  qrToken: z.string().min(5, 'QR token or ticket code is required'),
});

export const manualAttendanceSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  registrationId: z.string().min(1, 'Registration ID is required'),
});
