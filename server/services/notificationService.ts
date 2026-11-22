import type { NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.ts';

interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
}

export async function createNotification(
  input: CreateNotificationInput,
  tx?: Prisma.TransactionClient
): Promise<void> {
  const client = tx || prisma;
  await client.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      linkUrl: input.linkUrl,
    },
  });
}

export async function notifyConfirmedRegistrants(
  eventId: string,
  input: Omit<CreateNotificationInput, 'userId'>,
  tx?: Prisma.TransactionClient
): Promise<number> {
  const client = tx || prisma;
  const registrations = await client.registration.findMany({
    where: { eventId, status: 'CONFIRMED' },
    select: { studentId: true },
  });

  if (registrations.length === 0) return 0;

  await client.notification.createMany({
    data: registrations.map((r) => ({
      userId: r.studentId,
      type: input.type,
      title: input.title,
      message: input.message,
      linkUrl: input.linkUrl,
    })),
  });

  return registrations.length;
}
