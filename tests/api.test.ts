import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
import { UPLOADS_ROOT } from '../server/middleware/upload.ts';
import { prisma } from '../server/config/prisma.ts';

process.env.NODE_ENV = 'test';

const app = createApp();

describe('CampusConnect End-to-End API & Security Suite', () => {
  let studentToken = '';
  let secondStudentToken = '';
  let organizerToken = '';
  let secondOrganizerToken = '';
  let adminToken = '';
  let categoryId = '';
  let createdEventId = '';
  let secondEventId = '';
  let createdEventStartDate = '';
  let createdRegistrationId = '';
  let createdTicketQr = '';
  let createdCertificateId = '';
  let createdCertificateCode = '';

  const testEmails = [
    'test.student1@campus.edu',
    'test.student2@campus.edu',
    'test.organizer1@campus.edu',
    'test.organizer2@campus.edu',
    'test.admin@campus.edu',
  ];

  async function cleanupTestRecords() {
    const existingUsers = await prisma.user.findMany({
      where: { email: { in: testEmails } },
      select: { id: true },
    });
    const existingIds = existingUsers.map((u) => u.id);
    if (existingIds.length > 0) {
      await prisma.eventApproval.deleteMany({ where: { reviewerId: { in: existingIds } } });
      await prisma.attendance.deleteMany({ where: { markedById: { in: existingIds } } });
      await prisma.event.deleteMany({ where: { organizerId: { in: existingIds } } });
      await prisma.user.deleteMany({ where: { id: { in: existingIds } } });
    }
  }

  beforeAll(async () => {
    await cleanupTestRecords();

    const adminHash = await bcrypt.hash('AdminTest@123', 10);
    await prisma.user.create({
      data: {
        email: 'test.admin@campus.edu',
        passwordHash: adminHash,
        fullName: 'Test Admin',
        role: 'ADMIN',
        isActive: true,
      },
    });

    const cat = await prisma.eventCategory.findFirst();
    if (cat) {
      categoryId = cat.id;
    } else {
      const created = await prisma.eventCategory.create({
        data: { name: 'Test Tech', slug: `test-tech-${Date.now()}` },
      });
      categoryId = created.id;
    }
  });

  afterAll(async () => {
    await cleanupTestRecords();
    await prisma.$disconnect();
  });

  it('registers student and organizer accounts and rejects ADMIN self-registration', async () => {
    const adminAttempt = await request(app).post('/api/auth/register').send({
      email: 'hacker@campus.edu',
      password: 'Password@123',
      fullName: 'Hacker',
      role: 'ADMIN',
    });
    expect(adminAttempt.status).toBe(400);

    const stuRes = await request(app).post('/api/auth/register').send({
      email: 'test.student1@campus.edu',
      password: 'Password@123',
      fullName: 'Test Student One',
      role: 'STUDENT',
      universityId: `TEST-STU-${Date.now()}`,
      department: 'Computer Science',
    });
    expect(stuRes.status).toBe(201);
    expect(stuRes.body.data.user.role).toBe('STUDENT');
    studentToken = stuRes.body.data.token;

    const stu2Res = await request(app).post('/api/auth/register').send({
      email: 'test.student2@campus.edu',
      password: 'Password@123',
      fullName: 'Test Student Two',
      role: 'STUDENT',
    });
    expect(stu2Res.status).toBe(201);
    secondStudentToken = stu2Res.body.data.token;

    // Duplicate email prevention
    const dupRes = await request(app).post('/api/auth/register').send({
      email: 'test.student1@campus.edu',
      password: 'Password@123',
      fullName: 'Duplicate Student',
      role: 'STUDENT',
    });
    expect(dupRes.status).toBe(409);

    const orgRes = await request(app).post('/api/auth/register').send({
      email: 'test.organizer1@campus.edu',
      password: 'Password@123',
      fullName: 'Test Organizer One',
      role: 'ORGANIZER',
      organizationName: 'Test Robotics Club',
    });
    expect(orgRes.status).toBe(201);
    organizerToken = orgRes.body.data.token;

    const org2Res = await request(app).post('/api/auth/register').send({
      email: 'test.organizer2@campus.edu',
      password: 'Password@123',
      fullName: 'Test Organizer Two',
      role: 'ORGANIZER',
      organizationName: 'Other Club',
    });
    expect(org2Res.status).toBe(201);
    secondOrganizerToken = org2Res.body.data.token;
  });

  it('logs in valid users and rejects invalid credentials', async () => {
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'test.admin@campus.edu',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'test.admin@campus.edu',
      password: 'AdminTest@123',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('ADMIN');
  });

  it('enforces role-based authorization boundaries on protected APIs', async () => {
    const unauth = await request(app).get('/api/student/dashboard');
    expect(unauth.status).toBe(401);

    const studentInAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentInAdmin.status).toBe(403);

    const studentInOrganizer = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(studentInOrganizer.status).toBe(403);

    const orgInAdmin = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${organizerToken}`);
    expect(orgInAdmin.status).toBe(403);
  });

  it('serves public discovery endpoints without authentication and hides private/unpublished metadata', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.status).toBe('ok');

    const unauthSessionRes = await request(app).get('/api/auth/session');
    expect(unauthSessionRes.status).toBe(200);
    expect(unauthSessionRes.body.data.user).toBeNull();
    expect(unauthSessionRes.body.data.token).toBeNull();

    const authSessionRes = await request(app)
      .get('/api/auth/session')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(authSessionRes.status).toBe(200);
    expect(authSessionRes.body.data.user.role).toBe('STUDENT');

    const featuredRes = await request(app)
      .get('/api/events/featured')
      .set('Origin', 'http://localhost:3000');
    expect(featuredRes.status).toBe(200);
    expect(featuredRes.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(Array.isArray(featuredRes.body.data.events)).toBe(true);
    expect(Array.isArray(featuredRes.body.data.categories)).toBe(true);

    const publicCatsRes = await request(app).get('/api/categories');
    expect(publicCatsRes.status).toBe(200);
    expect(publicCatsRes.body.data[0].publishedEventCount).toBeTypeOf('number');
    expect(publicCatsRes.body.data[0].totalEventCount).toBeUndefined();

    const adminCatsRes = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminCatsRes.status).toBe(200);
    expect(adminCatsRes.body.data[0].totalEventCount).toBeTypeOf('number');

    const eventsRes = await request(app).get('/api/events');
    expect(eventsRes.status).toBe(200);
    expect(Array.isArray(eventsRes.body.data.events)).toBe(true);
  });

  it('creates an event with capacity 1, keeps drafts hidden publicly, and requires admin approval', async () => {
    const start = new Date(Date.now() + 7 * 86400000);
    start.setUTCHours(18, 30, 0, 0);
    createdEventStartDate = start.toISOString().slice(0, 10);
    const end = new Date(start.getTime() + 2 * 3600000);
    const deadline = new Date(start.getTime() - 3600000);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Integration Test Robotics Workshop',
        description: 'Automated test event verifying full event lifecycle, capacity, and QR tickets.',
        categoryId,
        venue: 'Engineering Lab 101',
        eventType: 'WORKSHOP',
        eligibility: 'All Students',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        registrationDeadline: deadline.toISOString(),
        capacity: 1,
        submitForApproval: true,
      });

    expect(createRes.status).toBe(201);
    createdEventId = createRes.body.data.id;
    expect(createRes.body.data.approvalStatus).toBe('PENDING_APPROVAL');

    // Pending event and its announcements are not accessible publicly before approval
    const pendingPublicRes = await request(app).get(`/api/events/${createdEventId}`);
    expect(pendingPublicRes.status).toBe(404);
    const pendingAnnRes = await request(app).get(`/api/announcements/event/${createdEventId}`);
    expect(pendingAnnRes.status).toBe(404);

    // Create a second approved event for cross-event QR ticket testing
    const secondCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Second Test Seminar',
        description: 'Second event used to validate wrong-event QR rejection and slug updates.',
        categoryId,
        venue: 'Auditorium B',
        eventType: 'SEMINAR',
        eligibility: 'All Students',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        registrationDeadline: deadline.toISOString(),
        capacity: 10,
        submitForApproval: true,
      });
    expect(secondCreate.status).toBe(201);
    secondEventId = secondCreate.body.data.id;
    await request(app)
      .post(`/api/admin/events/${secondEventId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED' });

    // Another organizer cannot edit this event
    const hijackEdit = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set('Authorization', `Bearer ${secondOrganizerToken}`)
      .send({
        title: 'Hijacked Title',
        description: 'Should be blocked by ownership check on server.',
        categoryId,
        venue: 'Room 1',
        eventType: 'WORKSHOP',
        eligibility: 'All',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        registrationDeadline: deadline.toISOString(),
        capacity: 10,
      });
    expect(hijackEdit.status).toBe(403);

    // Owner edit updates title and regenerates slug
    const ownerEdit = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Integration Test Robotics Workshop Updated',
        description: 'Automated test event verifying full event lifecycle, capacity, and QR tickets.',
        categoryId,
        venue: 'Engineering Lab 101',
        eventType: 'WORKSHOP',
        eligibility: 'All Students',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        registrationDeadline: deadline.toISOString(),
        capacity: 1,
      });
    expect(ownerEdit.status).toBe(200);
    expect(ownerEdit.body.data.slug).toContain('integration-test-robotics-workshop-updated');

    // Admin approves & publishes the event
    const approveRes = await request(app)
      .post(`/api/admin/events/${createdEventId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.approvalStatus).toBe('APPROVED');
    expect(approveRes.body.data.eventStatus).toBe('PUBLISHED');

    // Public event details omit organizer email & inclusive dateTo matches same-day afternoon UTC event
    const publicDetail = await request(app).get(`/api/events/${createdEventId}`);
    expect(publicDetail.status).toBe(200);
    expect(publicDetail.body.data.organizer.email).toBeUndefined();

    const dateFilterRes = await request(app).get(
      `/api/events?dateFrom=${createdEventStartDate}&dateTo=${createdEventStartDate}&limit=50`
    );
    expect(dateFilterRes.status).toBe(200);
    expect(dateFilterRes.body.data.events.some((e: { id: string }) => e.id === createdEventId)).toBe(
      true
    );
  });

  it('registers student, prevents duplicate/overflow, and releases seat upon cancellation', async () => {
    const reg1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ eventId: createdEventId });
    expect(reg1.status).toBe(201);
    expect(reg1.body.data.ticket.qrToken).toMatch(/^CC1:/);
    createdRegistrationId = reg1.body.data.id;

    // Duplicate registration blocked
    const dupReg = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ eventId: createdEventId });
    expect(dupReg.status).toBe(409);

    // Capacity=1 reached: second student blocked
    const capBlocked = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${secondStudentToken}`)
      .send({ eventId: createdEventId });
    expect(capBlocked.status).toBe(409);

    // Cancelling registration frees the seat for student 2, then student 2 cancels so student 1 re-registers cleanly
    const cancel1 = await request(app)
      .patch(`/api/registrations/${createdRegistrationId}/cancel`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(cancel1.status).toBe(200);

    const reg2 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${secondStudentToken}`)
      .send({ eventId: createdEventId });
    expect(reg2.status).toBe(201);

    await request(app)
      .patch(`/api/registrations/${reg2.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${secondStudentToken}`);

    const reReg1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ eventId: createdEventId });
    expect(reReg1.status).toBe(201);
    createdTicketQr = reReg1.body.data.ticket.qrToken;
  });

  it('verifies QR ticket once, prevents duplicate attendance, and generates downloadable PDF certificate', async () => {
    // Unrelated organizer cannot scan this event's ticket
    const wrongOrgScan = await request(app)
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer ${secondOrganizerToken}`)
      .send({ eventId: createdEventId, qrToken: createdTicketQr });
    expect(wrongOrgScan.status).toBe(403);

    // Tampered QR signature rejected
    const tamperedScan = await request(app)
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ eventId: createdEventId, qrToken: `${createdTicketQr}tampered` });
    expect(tamperedScan.status).toBe(400);

    // Ticket for event 1 rejected when scanned for event 2
    const wrongEventScan = await request(app)
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ eventId: secondEventId, qrToken: createdTicketQr });
    expect(wrongEventScan.status).toBe(400);
    expect(wrongEventScan.body.error.code).toBe('WRONG_EVENT_TICKET');

    // Valid QR scan succeeds & issues certificate
    const scanOk = await request(app)
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ eventId: createdEventId, qrToken: createdTicketQr });
    expect(scanOk.status).toBe(201);
    expect(scanOk.body.data.certificate.certificateCode).toMatch(/^CERT-/);
    createdCertificateId = scanOk.body.data.certificate.id;
    createdCertificateCode = scanOk.body.data.certificate.certificateCode;

    // Duplicate scan rejected
    const dupScan = await request(app)
      .post('/api/attendance/scan')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ eventId: createdEventId, qrToken: createdTicketQr });
    expect(dupScan.status).toBe(409);

    // Student downloads real PDF certificate
    const pdfRes = await request(app)
      .get(`/api/certificates/${createdCertificateId}/download`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Public certificate verification works
    const verifyRes = await request(app).get(
      `/api/certificates/verify/${createdCertificateCode}`
    );
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.certificateCode).toBe(createdCertificateCode);
  });

  it('validates image magic bytes on poster upload and updates category slug safely', async () => {
    const spoofedRes = await request(app)
      .post('/api/events/upload-poster')
      .set('Authorization', `Bearer ${organizerToken}`)
      .attach('poster', Buffer.from('not-actually-an-image'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoofedRes.status).toBe(400);
    expect(spoofedRes.body.error.code).toBe('INVALID_IMAGE_CONTENT');

    // Minimal valid 1x1 PNG magic bytes + header
    const validPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );
    const uploadOk = await request(app)
      .post('/api/events/upload-poster')
      .set('Authorization', `Bearer ${organizerToken}`)
      .attach('poster', validPng, { filename: 'valid.png', contentType: 'image/png' });
    expect(uploadOk.status).toBe(201);
    expect(uploadOk.body.data.posterUrl).toMatch(/^\/uploads\/posters\/.+\.png$/);

    // Clean up temporary test upload
    const uploadedName = path.basename(uploadOk.body.data.posterUrl as string);
    const uploadedPath = path.resolve(UPLOADS_ROOT, 'posters', uploadedName);
    if (fs.existsSync(uploadedPath)) {
      fs.unlinkSync(uploadedPath);
    }

    const uniqueCatName = `Test Cat ${Date.now()}`;
    const catCreate = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: uniqueCatName, description: 'Temporary test category' });
    expect(catCreate.status).toBe(201);
    const catId = catCreate.body.data.id;

    const renamedName = `${uniqueCatName} Renamed`;
    const catUpdate = await request(app)
      .put(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: renamedName, description: 'Updated description' });
    expect(catUpdate.status).toBe(200);
    expect(catUpdate.body.data.slug).toContain('renamed');

    // Duplicate category name on edit returns 409
    const existingCatRes = await request(app).get('/api/categories');
    const existingName = existingCatRes.body.data.find((c: { id: string }) => c.id !== catId)?.name;
    if (existingName) {
      const dupEdit = await request(app)
        .put(`/api/categories/${catId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: existingName });
      expect(dupEdit.status).toBe(409);
    }

    const catDel = await request(app)
      .delete(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(catDel.status).toBe(200);
  });

  it('supports Phase 1 semantic discovery, clash detection, waitlist FIFO promotion, and AI RBAC/fallback', async () => {
    const start = new Date(Date.now() + 7 * 86400000);
    start.setUTCHours(19, 0, 0, 0); // Overlaps with createdEventId (18:30–20:30 UTC)
    const end = new Date(start.getTime() + 2 * 3600000);
    const deadline = new Date(start.getTime() - 3600000);

    const createPhase1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Applied Autonomous Systems & ML Seminar',
        description:
          'Deep technical workshop on autonomous robotics navigation and artificial intelligence pipelines.',
        categoryId,
        venue: 'Remote Zoom Room A',
        eventType: 'SEMINAR',
        deliveryMode: 'ONLINE',
        department: 'Computer Science',
        tags: 'robotics, artificial intelligence, hardware',
        isFree: false,
        priceInCents: 1200,
        waitlistEnabled: true,
        eligibility: 'CS & Engineering Students',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        registrationDeadline: deadline.toISOString(),
        capacity: 1,
        submitForApproval: true,
      });
    expect(createPhase1.status).toBe(201);
    const p1EventId = createPhase1.body.data.id as string;

    const approveP1 = await request(app)
      .post(`/api/admin/events/${p1EventId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED' });
    expect(approveP1.status).toBe(200);

    // Semantic search via synonym ('machine learning' matches 'artificial intelligence') + filters
    const filterRes = await request(app)
      .get('/api/events?q=machine%20learning&deliveryMode=ONLINE&pricing=paid&department=Computer&sort=recommended')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(filterRes.status).toBe(200);
    const matched = filterRes.body.data.events.find((e: { id: string }) => e.id === p1EventId);
    expect(matched).toBeDefined();
    expect(matched.recommendationReason).toBeTypeOf('string');

    // Student 1 already registered for overlapping createdEventId -> clash detection triggers
    const clashRes = await request(app)
      .get(`/api/student/clashes?eventId=${p1EventId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(clashRes.status).toBe(200);
    expect(clashRes.body.data.hasClashes).toBe(true);

    // Student 1 fills capacity=1, Student 2 blocked without joinWaitlist (409 waitlistAvailable)
    const regS1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ eventId: p1EventId });
    expect(regS1.status).toBe(201);

    const blockedS2 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${secondStudentToken}`)
      .send({ eventId: p1EventId });
    expect(blockedS2.status).toBe(409);
    expect(blockedS2.body.error.details.waitlistAvailable).toBe(true);

    // Student 2 joins waitlist -> WAITLISTED #1
    const waitS2 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${secondStudentToken}`)
      .send({ eventId: p1EventId, joinWaitlist: true });
    expect(waitS2.status).toBe(201);
    expect(waitS2.body.data.status).toBe('WAITLISTED');
    expect(waitS2.body.data.waitlistPosition).toBe(1);

    // Student timetable returns schedule & clashPairs cleanly
    const timetableRes = await request(app)
      .get('/api/student/timetable')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(timetableRes.status).toBe(200);
    expect(Array.isArray(timetableRes.body.data.schedule)).toBe(true);
    expect(timetableRes.body.data.clashPairs.length).toBeGreaterThanOrEqual(1);

    // Student 1 cancels -> Student 2 is automatically promoted to CONFIRMED with QR ticket
    const cancelS1 = await request(app)
      .patch(`/api/registrations/${regS1.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(cancelS1.status).toBe(200);
    expect(cancelS1.body.data.promotedFromWaitlist).toBe(1);

    const s2Detail = await request(app)
      .get(`/api/events/${p1EventId}`)
      .set('Authorization', `Bearer ${secondStudentToken}`);
    expect(s2Detail.status).toBe(200);
    expect(s2Detail.body.data.myRegistration.status).toBe('CONFIRMED');
    expect(s2Detail.body.data.myRegistration.ticket.qrToken).toMatch(/^CC1:/);

    // AI endpoint RBAC & validation + transparent fallback when GEMINI_API_KEY is unset
    const studentAssistDenied = await request(app)
      .post('/api/ai/organizer-assist')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ task: 'draft_description', notes: 'Test robotics seminar' });
    expect(studentAssistDenied.status).toBe(403);

    const crossOrgAssistDenied = await request(app)
      .post('/api/ai/organizer-assist')
      .set('Authorization', `Bearer ${secondOrganizerToken}`)
      .send({ task: 'summarize_roster', eventId: p1EventId, notes: 'Summarize turnout' });
    expect(crossOrgAssistDenied.status).toBe(403);

    const aiChatRes = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ message: 'Find upcoming robotics and AI events' });
    expect([200, 503]).toContain(aiChatRes.status);
    if (aiChatRes.status === 503) {
      expect(aiChatRes.body.error.code).toBe('AI_SERVICE_UNAVAILABLE');
      expect(Array.isArray(aiChatRes.body.error.details.fallbackEvents)).toBe(true);
      expect(aiChatRes.body.error.details.fallbackEvents.length).toBeGreaterThan(0);
    } else {
      expect(aiChatRes.body.data.answer).toBeTypeOf('string');
      expect(Array.isArray(aiChatRes.body.data.matchedEvents)).toBe(true);
    }
  });
});
