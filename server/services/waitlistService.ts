import type { Prisma } from '@prisma/client';
import { createNotification } from './notificationService.ts';
import { createQrPayload, generateOpaqueTicketCode } from '../utils/crypto.ts';

export async function promoteWaitlistedRegistrations(
  tx: Prisma.TransactionClient,
  eventId: string,
  maxToPromote = 1
) {
  const event = await tx.event.findUnique({ where: { id: eventId } });
  if (
    !event ||
    event.approvalStatus !== 'APPROVED' ||
    event.eventStatus !== 'PUBLISHED' ||
    event.endTime <= new Date()
  ) {
    return [];
  }

  const confirmedCount = await tx.registration.count({
    where: { eventId, status: 'CONFIRMED' },
  });
  const availableSlots = Math.max(0, event.capacity - confirmedCount);
  const slots = Math.min(availableSlots, maxToPromote);
  if (slots <= 0) return [];

  const waitlisted = await tx.registration.findMany({
    where: { eventId, status: 'WAITLISTED' },
    orderBy: [{ waitlistedAt: 'asc' }, { registeredAt: 'asc' }],
    take: slots,
  });

  const promoted = [];
  const now = new Date();

  for (const reg of waitlisted) {
    const ticketCode = generateOpaqueTicketCode();
    const qrToken = createQrPayload(ticketCode, event.id);

    const updated = await tx.registration.update({
      where: { id: reg.id },
      data: {
        status: 'CONFIRMED',
        waitlistedAt: null,
        cancelledAt: null,
        registeredAt: now,
      },
    });

    await tx.ticket.upsert({
      where: { registrationId: reg.id },
      create: {
        ticketCode,
        qrToken,
        registrationId: reg.id,
        eventId: event.id,
        studentId: reg.studentId,
        status: 'VALID',
      },
      update: {
        ticketCode,
        qrToken,
        status: 'VALID',
        usedAt: null,
        issuedAt: now,
      },
    });

    await createNotification(
      {
        userId: reg.studentId,
        type: 'WAITLIST_PROMOTED',
        title: `Spot Confirmed from Waitlist: ${event.title}`,
        message: `A seat opened up for ${event.title}. You have been promoted from the waitlist and your QR ticket is ready.`,
        linkUrl: '/student/tickets',
      },
      tx
    );

    promoted.push(updated);
  }

  return promoted;
}
