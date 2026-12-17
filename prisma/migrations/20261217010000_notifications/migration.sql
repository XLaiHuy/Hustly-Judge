ALTER TABLE "Notification" ADD COLUMN "dedupe" TEXT,
ADD COLUMN "inApp" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "emailPending" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "emailSent" TIMESTAMP(3);
CREATE UNIQUE INDEX "Notification_dedupe_key" ON "Notification"("dedupe");