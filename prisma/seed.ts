import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import {
  createQrPayload,
  generateCertificateCode,
  generateOpaqueTicketCode,
} from '../server/utils/crypto.ts';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    throw new Error(
      'Refusing to wipe and seed demo accounts in NODE_ENV=production. Set ALLOW_PROD_SEED=true to override intentionally.'
    );
  }

  console.log('Seeding CampusConnect database...');

  // Clean existing records in dependency order for idempotent local seeding
  await prisma.activityLog.deleteMany();
  await prisma.eventApproval.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.eventCategory.deleteMany();
  await prisma.platformSetting.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.organizerProfile.deleteMany();
  await prisma.user.deleteMany();

  const [studentHash, organizerHash, adminHash] = await Promise.all([
    bcrypt.hash('Student@123', 10),
    bcrypt.hash('Organizer@123', 10),
    bcrypt.hash('Admin@123', 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@campusconnect.edu',
      passwordHash: adminHash,
      fullName: 'Dr. Catherine Mercer',
      role: 'ADMIN',
      isActive: true,
    },
  });

  const organizer1 = await prisma.user.create({
    data: {
      email: 'elena.vance@campus.edu',
      passwordHash: organizerHash,
      fullName: 'Elena Vance',
      role: 'ORGANIZER',
      organizerProfile: {
        create: {
          organizationName: 'ACM & Robotics Engineering Society',
          department: 'Computer Science & Engineering',
          designation: 'President & Lead Coordinator',
          phone: '555-0142',
          bio: 'Organizing hands-on hackathons, robotics labs, and applied AI workshops across the School of Engineering.',
        },
      },
    },
  });

  const organizer2 = await prisma.user.create({
    data: {
      email: 'marcus.thorne@campus.edu',
      passwordHash: organizerHash,
      fullName: 'Marcus Thorne',
      role: 'ORGANIZER',
      organizerProfile: {
        create: {
          organizationName: 'Campus Arts & Career Council',
          department: 'Design, Arts & Student Affairs',
          designation: 'Director of Campus Programming',
          phone: '555-0188',
          bio: 'Curating interdisciplinary design exhibitions, alumni career forums, and annual campus symposia.',
        },
      },
    },
  });

  const organizerBosscoder = await prisma.user.create({
    data: {
      email: 'events@bosscoder.edu',
      passwordHash: organizerHash,
      fullName: 'Bosscoder',
      role: 'ORGANIZER',
      organizerProfile: {
        create: {
          organizationName: 'Bosscoder',
          department: 'Computer Science & Industry Programs',
          designation: 'Program Partner',
          phone: '555-0194',
          bio: 'Hosting campus engineering sprints, coding challenges, and Tech Fest.',
        },
      },
    },
  });

  const student1 = await prisma.user.create({
    data: {
      email: 'alex.rivera@campus.edu',
      passwordHash: studentHash,
      fullName: 'Alex Rivera',
      role: 'STUDENT',
      studentProfile: {
        create: {
          universityId: 'STU-2026-1042',
          department: 'Computer Science',
          academicYear: 'Junior (Year 3)',
          phone: '555-0119',
          interests: 'AI Systems, Robotics, Product Design',
        },
      },
    },
  });

  const student2 = await prisma.user.create({
    data: {
      email: 'maya.patel@campus.edu',
      passwordHash: studentHash,
      fullName: 'Maya Patel',
      role: 'STUDENT',
      studentProfile: {
        create: {
          universityId: 'STU-2026-1087',
          department: 'Biomedical Engineering',
          academicYear: 'Senior (Year 4)',
          interests: 'Biotech, Hardware Prototyping, Research',
        },
      },
    },
  });

  const student3 = await prisma.user.create({
    data: {
      email: 'jordan.chen@campus.edu',
      passwordHash: studentHash,
      fullName: 'Jordan Chen',
      role: 'STUDENT',
      studentProfile: {
        create: {
          universityId: 'STU-2026-1124',
          department: 'Architecture & Industrial Design',
          academicYear: 'Sophomore (Year 2)',
          interests: 'Exhibition Design, Typography, Career Mentorship',
        },
      },
    },
  });

  const categories = await Promise.all([
    prisma.eventCategory.create({
      data: {
        name: 'Technology & Hackathons',
        slug: 'technology-hackathons',
        description: 'Software engineering sprints, robotics competitions, and hands-on developer labs.',
      },
    }),
    prisma.eventCategory.create({
      data: {
        name: 'Design & Arts',
        slug: 'design-arts',
        description: 'Gallery showcases, industrial design critiques, and contemporary visual arts.',
      },
    }),
    prisma.eventCategory.create({
      data: {
        name: 'Career & Leadership',
        slug: 'career-leadership',
        description: 'Executive panels, alumni recruiting forums, and professional skill workshops.',
      },
    }),
    prisma.eventCategory.create({
      data: {
        name: 'Science & Research',
        slug: 'science-research',
        description: 'Interdisciplinary lab workshops, biotechnology seminars, and research colloquia.',
      },
    }),
    prisma.eventCategory.create({
      data: {
        name: 'Cultural & Music',
        slug: 'cultural-music',
        description: 'Student cultural nights, chamber performances, and campus heritage festivals.',
      },
    }),
    prisma.eventCategory.create({
      data: {
        name: 'Athletics & Wellness',
        slug: 'athletics-wellness',
        description: 'Intramural tournaments, outdoor recreation, and student mindfulness sessions.',
      },
    }),
  ]);

  const [catTech, catDesign, catCareer, catScience] = categories;

  const now = new Date();
  const daysFromNow = (days: number, hour = 10) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  const todayStart = new Date(now.getTime() + 30 * 60 * 1000);
  const todayEnd = new Date(now.getTime() + 3.5 * 60 * 60 * 1000);
  const todayDeadline = new Date(now.getTime() + 3 * 60 * 60 * 1000);

  const eventRoboticsCompetition = await prisma.event.create({
    data: {
      title: 'Campus Robotics Competition',
      slug: 'campus-robotics-competition',
      description:
        'Autonomous rover navigation, line-following speed trials, and head-to-head bot engineering rounds hosted by the ACM & Robotics Engineering Society. Teams check in at the arena floor for hardware safety inspection prior to the qualifying brackets.',
      posterUrl: '/src/assets/images/poster_robotics_sprint_1795816721133.jpg',
      venue: 'Hargrove Engineering Arena, Robotics Court 1',
      eventType: 'HACKATHON',
      deliveryMode: 'IN_PERSON',
      department: 'Computer Science & Engineering',
      tags: 'robotics, autonomous, hardware, embedded, competition',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: true,
      eligibility: 'Open to all undergraduate & graduate students',
      startTime: todayStart,
      endTime: todayEnd,
      registrationDeadline: todayDeadline,
      capacity: 80,
      approvalStatus: 'APPROVED',
      eventStatus: 'PUBLISHED',
      categoryId: catTech.id,
      organizerId: organizer1.id,
    },
  });

  const eventHackathon = await prisma.event.create({
    data: {
      title: 'Annual Campus AI & Robotics Hackathon',
      slug: 'annual-campus-ai-robotics-hackathon',
      description:
        'Join 120 student builders across engineering, computer science, and design for a 24-hour hardware and AI systems sprint. Mentors from university research labs and industry partners will guide teams from prototype to live demo. Hardware kits, power stations, and meals are provided for all confirmed registrants.',
      posterUrl: '/src/assets/images/poster_robotics_sprint_1795816721133.jpg',
      venue: 'Hargrove Engineering Hall, Atrium & Labs 201–208',
      eventType: 'HACKATHON',
      deliveryMode: 'HYBRID',
      department: 'Computer Science',
      tags: 'ai, machine learning, robotics, hackathon, coding, systems',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: true,
      eligibility: 'Open to all undergraduate & graduate students',
      startTime: daysFromNow(7, 9),
      endTime: daysFromNow(8, 17),
      registrationDeadline: daysFromNow(6, 23),
      capacity: 120,
      approvalStatus: 'APPROVED',
      eventStatus: 'PUBLISHED',
      categoryId: catTech.id,
      organizerId: organizer1.id,
    },
  });

  const eventDesign = await prisma.event.create({
    data: {
      title: 'Iterations: Campus Arts & Design Symposium',
      slug: 'iterations-campus-arts-design-symposium',
      description:
        'An afternoon exhibition and panel exploring spatial typography, kinetic sculpture, and sustainable product architecture. Features juried student installations alongside keynote critiques from visiting design directors.',
      posterUrl: '/src/assets/images/poster_design_gallery_1795816720902.jpg',
      venue: 'West Campus Fine Arts Pavilion, Main Gallery',
      eventType: 'CULTURAL',
      deliveryMode: 'IN_PERSON',
      department: 'Architecture & Industrial Design',
      tags: 'design, typography, ui, ux, exhibition, product design',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: true,
      eligibility: 'Open to all students and faculty',
      startTime: daysFromNow(12, 13),
      endTime: daysFromNow(12, 18),
      registrationDeadline: daysFromNow(11, 20),
      capacity: 85,
      approvalStatus: 'APPROVED',
      eventStatus: 'PUBLISHED',
      categoryId: catDesign.id,
      organizerId: organizer2.id,
    },
  });

  const eventCareer = await prisma.event.create({
    data: {
      title: 'University Leadership & Tech Career Forum',
      slug: 'university-leadership-tech-career-forum',
      description:
        'Connect with engineering leaders, product directors, and university alumni during an interactive keynote and Q&A forum. Bring your resume for afternoon portfolio reviews and structured networking roundtables.',
      posterUrl: '/src/assets/images/poster_career_rooftop_1795816720948.jpg',
      venue: 'Founders Auditorium, Tiered Lecture Hall A',
      eventType: 'CAREER',
      deliveryMode: 'HYBRID',
      department: 'Design, Arts & Student Affairs',
      tags: 'career, internships, mentorship, networking, resume, leadership',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: true,
      eligibility: 'Sophomores, Juniors, Seniors & Grad Students',
      startTime: daysFromNow(16, 14),
      endTime: daysFromNow(16, 17),
      registrationDeadline: daysFromNow(15, 18),
      capacity: 200,
      approvalStatus: 'APPROVED',
      eventStatus: 'PUBLISHED',
      categoryId: catCareer.id,
      organizerId: organizer2.id,
    },
  });

  const eventScience = await prisma.event.create({
    data: {
      title: 'Biotech & Environmental Robotics Lab Workshop',
      slug: 'biotech-environmental-robotics-lab-workshop',
      description:
        'Hands-on instrumentation workshop combining optical microscopy, automated robotic sampling arms, and ecological telemetry analysis. Limited bench capacity ensures every participant operates lab hardware directly.',
      posterUrl: '/src/assets/images/poster_biotech_greenhouse_1795816720897.jpg',
      venue: 'North Science Complex, Bio-Robotics Lab 3B',
      eventType: 'WORKSHOP',
      deliveryMode: 'IN_PERSON',
      department: 'Biomedical Engineering',
      tags: 'biotech, robotics, research, hardware prototyping, lab',
      isFree: false,
      priceInCents: 1500,
      waitlistEnabled: true,
      eligibility: 'STEM majors or completion of Intro Lab Safety',
      startTime: daysFromNow(21, 10),
      endTime: daysFromNow(21, 15),
      registrationDeadline: daysFromNow(19, 23),
      capacity: 40,
      approvalStatus: 'APPROVED',
      eventStatus: 'PUBLISHED',
      categoryId: catScience.id,
      organizerId: organizer1.id,
    },
  });

  const eventTechFest = await prisma.event.create({
    data: {
      title: 'Tech Fest',
      slug: 'tech-fest-bosscoder',
      description:
        'Full-day campus Tech Fest presented by Bosscoder featuring competitive coding rounds, system design challenges, live project demos, and mentor sessions.',
      posterUrl: '/src/assets/images/poster_robotics_sprint_1795816721133.jpg',
      venue: 'Main Auditorium & Tech Plaza',
      eventType: 'HACKATHON',
      deliveryMode: 'IN_PERSON',
      department: 'Computer Science',
      tags: 'coding, software engineering, system design, algorithms, competition',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: true,
      eligibility: 'Open to all enrolled students',
      startTime: new Date(2026, 11, 18, 10, 0, 0, 0),
      endTime: new Date(2026, 11, 18, 18, 0, 0, 0),
      registrationDeadline: new Date(2026, 11, 17, 23, 59, 0, 0),
      capacity: 300,
      approvalStatus: 'APPROVED',
      eventStatus: 'PUBLISHED',
      categoryId: catTech.id,
      organizerId: organizerBosscoder.id,
    },
  });

  const eventPastSummit = await prisma.event.create({
    data: {
      title: 'Autumn Campus Innovation Summit Keynote',
      slug: 'autumn-campus-innovation-summit-keynote',
      description:
        'Our flagship fall semester summit uniting student research teams, startup founders, and faculty labs for cross-disciplinary lightning talks and prototype showcases.',
      posterUrl: '/src/assets/images/hero_campus_evening_1795816720071.jpg',
      venue: 'Hargrove Innovation Center, Central Atrium',
      eventType: 'SEMINAR',
      deliveryMode: 'IN_PERSON',
      department: 'Computer Science & Engineering',
      tags: 'innovation, startups, research, keynote',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: false,
      eligibility: 'Open to all enrolled students',
      startTime: daysFromNow(-14, 9),
      endTime: daysFromNow(-14, 17),
      registrationDeadline: daysFromNow(-15, 23),
      capacity: 250,
      approvalStatus: 'APPROVED',
      eventStatus: 'COMPLETED',
      categoryId: catTech.id,
      organizerId: organizer1.id,
    },
  });

  const eventPending = await prisma.event.create({
    data: {
      title: 'Cloud Native Distributed Systems Workshop',
      slug: 'cloud-native-distributed-systems-workshop',
      description:
        'Deep-dive technical workshop covering container orchestration, service observability, and resilient database migrations for senior capstone teams.',
      posterUrl: '/src/assets/images/poster_robotics_sprint_1795816721133.jpg',
      venue: 'Engineering Building, Seminar Room 104',
      eventType: 'WORKSHOP',
      deliveryMode: 'ONLINE',
      department: 'Computer Science',
      tags: 'cloud, distributed systems, backend, docker, devops',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: true,
      eligibility: 'CS & Engineering Juniors and Seniors',
      startTime: daysFromNow(28, 13),
      endTime: daysFromNow(28, 17),
      registrationDeadline: daysFromNow(26, 23),
      capacity: 60,
      approvalStatus: 'PENDING_APPROVAL',
      eventStatus: 'DRAFT',
      categoryId: catTech.id,
      organizerId: organizer1.id,
    },
  });

  await prisma.event.create({
    data: {
      title: 'Spring Product Design Portfolio Critique',
      slug: 'spring-product-design-portfolio-critique',
      description:
        'Small-group portfolio review session for industrial and digital product design students preparing for summer internships.',
      posterUrl: '/src/assets/images/poster_design_gallery_1795816720902.jpg',
      venue: 'Design Studio 4, East Wing',
      eventType: 'WORKSHOP',
      deliveryMode: 'IN_PERSON',
      department: 'Architecture & Industrial Design',
      tags: 'design, portfolio, ux, internships',
      isFree: true,
      priceInCents: 0,
      waitlistEnabled: true,
      eligibility: 'Design & Architecture students',
      startTime: daysFromNow(35, 15),
      endTime: daysFromNow(35, 18),
      registrationDeadline: daysFromNow(33, 23),
      capacity: 30,
      approvalStatus: 'DRAFT',
      eventStatus: 'DRAFT',
      categoryId: catDesign.id,
      organizerId: organizer2.id,
    },
  });

  // Event approval history for approved events
  for (const ev of [
    eventRoboticsCompetition,
    eventHackathon,
    eventDesign,
    eventCareer,
    eventScience,
    eventTechFest,
    eventPastSummit,
  ]) {
    await prisma.eventApproval.create({
      data: {
        eventId: ev.id,
        reviewerId: admin.id,
        decision: 'APPROVED',
        reason: 'Meets campus safety, venue scheduling, and student programming guidelines.',
      },
    });
  }

  // Create upcoming registrations & tickets
  const regAlexHackathonCode = generateOpaqueTicketCode();
  await prisma.registration.create({
    data: {
      eventId: eventHackathon.id,
      studentId: student1.id,
      status: 'CONFIRMED',
      ticket: {
        create: {
          ticketCode: regAlexHackathonCode,
          qrToken: createQrPayload(regAlexHackathonCode, eventHackathon.id),
          eventId: eventHackathon.id,
          studentId: student1.id,
          status: 'VALID',
        },
      },
    },
  });

  const regAlexCareerCode = generateOpaqueTicketCode();
  await prisma.registration.create({
    data: {
      eventId: eventCareer.id,
      studentId: student1.id,
      status: 'CONFIRMED',
      ticket: {
        create: {
          ticketCode: regAlexCareerCode,
          qrToken: createQrPayload(regAlexCareerCode, eventCareer.id),
          eventId: eventCareer.id,
          studentId: student1.id,
          status: 'VALID',
        },
      },
    },
  });

  const regMayaHackathonCode = generateOpaqueTicketCode();
  await prisma.registration.create({
    data: {
      eventId: eventHackathon.id,
      studentId: student2.id,
      status: 'CONFIRMED',
      ticket: {
        create: {
          ticketCode: regMayaHackathonCode,
          qrToken: createQrPayload(regMayaHackathonCode, eventHackathon.id),
          eventId: eventHackathon.id,
          studentId: student2.id,
          status: 'VALID',
        },
      },
    },
  });

  const regMayaScienceCode = generateOpaqueTicketCode();
  await prisma.registration.create({
    data: {
      eventId: eventScience.id,
      studentId: student2.id,
      status: 'CONFIRMED',
      ticket: {
        create: {
          ticketCode: regMayaScienceCode,
          qrToken: createQrPayload(regMayaScienceCode, eventScience.id),
          eventId: eventScience.id,
          studentId: student2.id,
          status: 'VALID',
        },
      },
    },
  });

  const regJordanDesignCode = generateOpaqueTicketCode();
  await prisma.registration.create({
    data: {
      eventId: eventDesign.id,
      studentId: student3.id,
      status: 'CONFIRMED',
      ticket: {
        create: {
          ticketCode: regJordanDesignCode,
          qrToken: createQrPayload(regJordanDesignCode, eventDesign.id),
          eventId: eventDesign.id,
          studentId: student3.id,
          status: 'VALID',
        },
      },
    },
  });

  // Past event verified attendance + issued certificate for Alex & Maya
  for (const stu of [student1, student2]) {
    const code = generateOpaqueTicketCode();
    const reg = await prisma.registration.create({
      data: {
        eventId: eventPastSummit.id,
        studentId: stu.id,
        status: 'CONFIRMED',
        registeredAt: daysFromNow(-18, 12),
        ticket: {
          create: {
            ticketCode: code,
            qrToken: createQrPayload(code, eventPastSummit.id),
            eventId: eventPastSummit.id,
            studentId: stu.id,
            status: 'USED',
            usedAt: daysFromNow(-14, 9),
          },
        },
      },
      include: { ticket: true },
    });

    const att = await prisma.attendance.create({
      data: {
        eventId: eventPastSummit.id,
        studentId: stu.id,
        ticketId: reg.ticket!.id,
        markedById: organizer1.id,
        method: 'QR_SCAN',
        checkedInAt: daysFromNow(-14, 9),
      },
    });

    await prisma.certificate.create({
      data: {
        certificateCode: generateCertificateCode(),
        eventId: eventPastSummit.id,
        studentId: stu.id,
        attendanceId: att.id,
        issuedAt: daysFromNow(-14, 17),
      },
    });
  }

  // Announcements
  await prisma.announcement.create({
    data: {
      eventId: eventHackathon.id,
      authorId: organizer1.id,
      title: 'Hardware Kit Check-In Opens at 8:30 AM',
      message:
        'Please have your CampusConnect QR ticket ready at the Hargrove Atrium desk starting at 8:30 AM so teams can pick up microcontroller kits before the opening keynote.',
    },
  });

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: student1.id,
        type: 'CERTIFICATE_AVAILABLE',
        title: 'Certificate Ready: Autumn Campus Innovation Summit Keynote',
        message: 'Your verified participation certificate is now available for PDF download.',
        linkUrl: '/student/certificates',
        isRead: false,
      },
      {
        userId: student1.id,
        type: 'ANNOUNCEMENT',
        title: 'Annual Campus AI & Robotics Hackathon: Hardware Kit Check-In Opens at 8:30 AM',
        message: 'Please have your CampusConnect QR ticket ready at the Hargrove Atrium desk.',
        linkUrl: `/events/${eventHackathon.id}`,
        isRead: false,
      },
      {
        userId: organizer1.id,
        type: 'EVENT_APPROVAL',
        title: 'Pending Review: Cloud Native Distributed Systems Workshop',
        message: 'Your workshop submission is awaiting administrator review.',
        linkUrl: '/organizer/events',
        isRead: false,
      },
    ],
  });

  // Activity Logs
  await prisma.activityLog.createMany({
    data: [
      {
        actorId: admin.id,
        action: 'EVENT_APPROVED',
        targetType: 'Event',
        targetId: eventHackathon.id,
        details: 'Approved "Annual Campus AI & Robotics Hackathon"',
      },
      {
        actorId: organizer1.id,
        action: 'EVENT_SUBMITTED_FOR_APPROVAL',
        targetType: 'Event',
        targetId: eventPending.id,
        details: 'Submitted "Cloud Native Distributed Systems Workshop" for admin approval',
      },
    ],
  });

  // Platform Settings
  await prisma.platformSetting.createMany({
    data: [
      {
        key: 'institution_name',
        value: 'Westbridge University',
        description: 'Official campus name displayed on certificates and public headers',
      },
      {
        key: 'require_admin_approval',
        value: 'true',
        description: 'Require administrator review before organizer events can be published',
      },
      {
        key: 'auto_issue_certificates',
        value: 'true',
        description: 'Automatically issue PDF participation certificates upon verified attendance',
      },
      {
        key: 'support_email',
        value: 'events-support@campusconnect.edu',
        description: 'Campus event office contact email',
      },
    ],
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
