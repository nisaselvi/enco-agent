-- CreateTable
CREATE TABLE "ServiceRequest" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "message" TEXT NOT NULL,
    "serviceType" TEXT,
    "label" TEXT,
    "labelReason" TEXT,
    "mailSent" BOOLEAN NOT NULL DEFAULT false,
    "mailSentAt" TIMESTAMP(3),
    "source" TEXT NOT NULL DEFAULT 'webhook',
    "rawPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobApplication" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "cvFileUrl" TEXT,
    "jobListingId" TEXT,
    "label" TEXT,
    "labelReason" TEXT,
    "mailSent" BOOLEAN NOT NULL DEFAULT false,
    "mailSentAt" TIMESTAMP(3),
    "pushedToJobsense" BOOLEAN NOT NULL DEFAULT false,
    "jobsenseCvId" TEXT,
    "source" TEXT NOT NULL DEFAULT 'webhook',
    "rawPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobApplication_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_jobListingId_fkey" FOREIGN KEY ("jobListingId") REFERENCES "JobListing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
