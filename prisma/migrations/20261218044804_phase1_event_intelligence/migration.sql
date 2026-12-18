-- AlterTable
ALTER TABLE "Registration" ADD COLUMN "waitlistedAt" DATETIME;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "posterUrl" TEXT,
    "venue" TEXT NOT NULL,
    "eventType" TEXT NOT NULL DEFAULT 'WORKSHOP',
    "deliveryMode" TEXT NOT NULL DEFAULT 'IN_PERSON',
    "department" TEXT,
    "tags" TEXT,
    "isFree" BOOLEAN NOT NULL DEFAULT true,
    "priceInCents" INTEGER NOT NULL DEFAULT 0,
    "waitlistEnabled" BOOLEAN NOT NULL DEFAULT true,
    "eligibility" TEXT NOT NULL DEFAULT 'Open to all enrolled students',
    "startTime" DATETIME NOT NULL,
    "endTime" DATETIME NOT NULL,
    "registrationDeadline" DATETIME NOT NULL,
    "capacity" INTEGER NOT NULL,
    "approvalStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "eventStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "rejectionReason" TEXT,
    "categoryId" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Event_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "EventCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Event_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Event" ("approvalStatus", "capacity", "categoryId", "createdAt", "description", "eligibility", "endTime", "eventStatus", "eventType", "id", "organizerId", "posterUrl", "registrationDeadline", "rejectionReason", "slug", "startTime", "title", "updatedAt", "venue") SELECT "approvalStatus", "capacity", "categoryId", "createdAt", "description", "eligibility", "endTime", "eventStatus", "eventType", "id", "organizerId", "posterUrl", "registrationDeadline", "rejectionReason", "slug", "startTime", "title", "updatedAt", "venue" FROM "Event";
DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");
CREATE INDEX "Event_approvalStatus_eventStatus_idx" ON "Event"("approvalStatus", "eventStatus");
CREATE INDEX "Event_categoryId_idx" ON "Event"("categoryId");
CREATE INDEX "Event_organizerId_idx" ON "Event"("organizerId");
CREATE INDEX "Event_startTime_idx" ON "Event"("startTime");
CREATE INDEX "Event_deliveryMode_idx" ON "Event"("deliveryMode");
CREATE INDEX "Event_isFree_idx" ON "Event"("isFree");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Registration_eventId_status_waitlistedAt_idx" ON "Registration"("eventId", "status", "waitlistedAt");
