/*
  Warnings:

  - A unique constraint covering the columns `[ackToken]` on the table `CvSubmission` will be added. If there are existing duplicate values, this will fail.
  - The required column `ackToken` was added to the `CvSubmission` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- AlterTable
ALTER TABLE "CvSubmission" ADD COLUMN "ackToken" TEXT,
ADD COLUMN "completedAt" TIMESTAMP(3),
ADD COLUMN "status" TEXT NOT NULL DEFAULT 'new';
UPDATE "CvSubmission" SET "ackToken" = gen_random_uuid()::TEXT WHERE "ackToken" IS NULL;
ALTER TABLE "CvSubmission" ALTER COLUMN "ackToken" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "CvSubmission_ackToken_key" ON "CvSubmission"("ackToken");
