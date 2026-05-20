/*
  Warnings:

  - A unique constraint covering the columns `[ackToken]` on the table `ContactForm` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ackToken]` on the table `JobApplication` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ackToken]` on the table `ServiceRequest` will be added. If there are existing duplicate values, this will fail.
  - The required column `ackToken` was added to the `ContactForm` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `ackToken` was added to the `JobApplication` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `ackToken` was added to the `ServiceRequest` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- AlterTable
ALTER TABLE "ContactForm" ADD COLUMN "ackToken" TEXT,
ADD COLUMN "completedAt" TIMESTAMP(3),
ADD COLUMN "status" TEXT NOT NULL DEFAULT 'new';
UPDATE "ContactForm" SET "ackToken" = gen_random_uuid()::TEXT WHERE "ackToken" IS NULL;
ALTER TABLE "ContactForm" ALTER COLUMN "ackToken" SET NOT NULL;

-- AlterTable
ALTER TABLE "JobApplication" ADD COLUMN "ackToken" TEXT,
ADD COLUMN "completedAt" TIMESTAMP(3),
ADD COLUMN "status" TEXT NOT NULL DEFAULT 'new';
UPDATE "JobApplication" SET "ackToken" = gen_random_uuid()::TEXT WHERE "ackToken" IS NULL;
ALTER TABLE "JobApplication" ALTER COLUMN "ackToken" SET NOT NULL;

-- AlterTable
ALTER TABLE "ServiceRequest" ADD COLUMN "ackToken" TEXT,
ADD COLUMN "completedAt" TIMESTAMP(3),
ADD COLUMN "status" TEXT NOT NULL DEFAULT 'new';
UPDATE "ServiceRequest" SET "ackToken" = gen_random_uuid()::TEXT WHERE "ackToken" IS NULL;
ALTER TABLE "ServiceRequest" ALTER COLUMN "ackToken" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ContactForm_ackToken_key" ON "ContactForm"("ackToken");

-- CreateIndex
CREATE UNIQUE INDEX "JobApplication_ackToken_key" ON "JobApplication"("ackToken");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceRequest_ackToken_key" ON "ServiceRequest"("ackToken");
