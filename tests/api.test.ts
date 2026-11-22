import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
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
  let createdTicketQr = '';
  let createdCertificateId = '';
  let createdCertificateCode = '';

  beforeAll(async () => {
    // Ensure a clean, deterministic test state using unique test accounts
    const testEmails = [
      'test.student1@campus.edu',
      'test.student2@campus.edu',
      'test.organizer1@campus.edu',
      'test.organizer2@campus.edu',
      'test.admin@campus.edu',
    ];
    await prisma.user.deleteMany({ where: { email: { in: testEmails } } });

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

  it('creates an event with capacity 1, submits for approval, and requires admin approval', async () => {
    const start = new Date(Date.now() + 7 * 86400000);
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

    // Admin approves & publishes the event
    const approveRes = await request(app)
      .post(`/api/admin/events/${createdEventId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.approvalStatus).toBe('APPROVED');
    expect(approveRes.body.data.eventStatus).toBe('PUBLISHED');
  });

  it('registers student, prevents duplicate registration, and enforces capacity limits', async () => {
    const reg1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ eventId: createdEventId });
    expect(reg1.status).toBe(201);
    expect(reg1.body.data.ticket.qrToken).toMatch(/^CC1:/);
    createdTicketQr = reg1.body.data.ticket.qrToken;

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
});
