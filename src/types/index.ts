export type UserRole = 'STUDENT' | 'ORGANIZER' | 'ADMIN';

export type EventType =
  | 'WORKSHOP'
  | 'SEMINAR'
  | 'HACKATHON'
  | 'CULTURAL'
  | 'SPORTS'
  | 'CAREER'
  | 'OTHER';

export type DeliveryMode = 'IN_PERSON' | 'ONLINE' | 'HYBRID';

export type ApprovalStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'CHANGES_REQUESTED';

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'COMPLETED' | 'CANCELLED';

export interface StudentProfile {
  id: string;
  universityId?: string | null;
  department?: string | null;
  academicYear?: string | null;
  phone?: string | null;
  bio?: string | null;
  interests?: string | null;
}

export interface OrganizerProfile {
  id: string;
  organizationName: string;
  department?: string | null;
  designation?: string | null;
  phone?: string | null;
  bio?: string | null;
  website?: string | null;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string | null;
  notifyEmail: boolean;
  notifyInApp: boolean;
  createdAt: string;
  studentProfile?: StudentProfile | null;
  organizerProfile?: OrganizerProfile | null;
}

export interface EventCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  eventCount?: number;
  publishedEventCount?: number;
  totalEventCount?: number;
}

export interface ScheduleClash {
  eventId: string;
  title: string;
  venue: string;
  startTime: string;
  endTime: string;
  status: string;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  posterUrl?: string | null;
  venue: string;
  eventType: EventType;
  deliveryMode?: DeliveryMode;
  department?: string | null;
  tags?: string | null;
  isFree?: boolean;
  priceInCents?: number;
  waitlistEnabled?: boolean;
  eligibility: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  capacity: number;
  registrationCount: number;
  waitlistCount?: number;
  spotsRemaining: number;
  attendanceCount?: number;
  approvalStatus: ApprovalStatus;
  eventStatus: EventStatus;
  rejectionReason?: string | null;
  categoryId: string;
  organizerId: string;
  category: { id: string; name: string; slug: string };
  organizer: {
    id: string;
    fullName: string;
    email?: string;
    organizerProfile?: { organizationName: string; department?: string | null; bio?: string | null } | null;
  };
  isRegistered?: boolean;
  isWaitlisted?: boolean;
  waitlistPosition?: number | null;
  clashes?: ScheduleClash[];
  similarEvents?: EventItem[];
  recommendationReason?: string;
  recommendationScore?: number;
  announcements?: AnnouncementItem[];
  approvals?: EventApprovalItem[];
  myRegistration?: RegistrationItem | null;
  createdAt: string;
}

export interface TicketItem {
  id: string;
  ticketCode: string;
  qrToken: string;
  qrDataUrl?: string;
  registrationId: string;
  eventId: string;
  studentId: string;
  status: 'VALID' | 'USED' | 'CANCELLED';
  issuedAt: string;
  usedAt?: string | null;
  event?: EventItem;
  student?: {
    id: string;
    fullName: string;
    email: string;
    studentProfile?: { universityId?: string | null; department?: string | null } | null;
  };
  attendance?: AttendanceItem | null;
}

export interface AttendanceItem {
  id: string;
  eventId: string;
  studentId: string;
  ticketId: string;
  method: 'QR_SCAN' | 'MANUAL';
  checkedInAt: string;
  certificate?: CertificateItem | null;
}

export interface CertificateItem {
  id: string;
  certificateCode: string;
  eventId: string;
  studentId: string;
  attendanceId: string;
  issuedAt: string;
  downloadedCount: number;
  event?: {
    id: string;
    title: string;
    venue: string;
    startTime: string;
    endTime?: string;
    category?: { name: string };
    organizer?: {
      fullName: string;
      organizerProfile?: { organizationName: string } | null;
    };
  };
  attendance?: { checkedInAt: string; method: string };
}

export interface RegistrationItem {
  id: string;
  eventId: string;
  studentId: string;
  status: 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';
  notes?: string | null;
  registeredAt: string;
  waitlistedAt?: string | null;
  waitlistPosition?: number | null;
  cancelledAt?: string | null;
  event: EventItem;
  ticket?: TicketItem | null;
}

export interface TimetableResponse {
  schedule: {
    registrationId: string;
    status: 'CONFIRMED' | 'WAITLISTED';
    event: {
      id: string;
      title: string;
      venue: string;
      eventType: EventType;
      deliveryMode: DeliveryMode;
      startTime: string;
      endTime: string;
      registrationDeadline: string;
      category: { id: string; name: string };
      organizer: {
        fullName: string;
        organizerProfile?: { organizationName: string } | null;
      };
    };
    ticket?: { id: string; ticketCode: string; status: string } | null;
    clashes: ScheduleClash[];
  }[];
  clashPairs: {
    eventA: { id: string; title: string; startTime: string; endTime: string };
    eventB: { id: string; title: string; startTime: string; endTime: string };
  }[];
  upcomingDeadlines: {
    id: string;
    title: string;
    venue: string;
    startTime: string;
    registrationDeadline: string;
    spotsRemaining: number;
    category: { id: string; name: string };
  }[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  linkUrl?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  eventId: string;
  authorId: string;
  title: string;
  message: string;
  createdAt: string;
  author: { id: string; fullName: string };
}

export interface EventApprovalItem {
  id: string;
  eventId: string;
  reviewerId: string;
  decision: 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';
  reason?: string | null;
  reviewedAt: string;
  event?: { id: string; title: string };
  reviewer: { id: string; fullName: string };
}
