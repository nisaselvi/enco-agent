-- CreateTable
CREATE TABLE "ContactForm" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "message" TEXT NOT NULL,
    "label" TEXT,
    "labelReason" TEXT,
    "mailSent" BOOLEAN NOT NULL DEFAULT false,
    "mailSentAt" TIMESTAMP(3),
    "source" TEXT NOT NULL DEFAULT 'webhook',
    "rawPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactForm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CvSubmission" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "cvFileUrl" TEXT,
    "cvText" TEXT,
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

    CONSTRAINT "CvSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobListing" (
    "id" TEXT NOT NULL,
    "encoId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "description" TEXT,
    "publishedAt" TIMESTAMP(3),
    "deadline" TIMESTAMP(3),
    "pushedToJobsense" BOOLEAN NOT NULL DEFAULT false,
    "jobsenseJobId" TEXT,
    "pushedToJobsenseAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentRouting" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DepartmentRouting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JobListing_encoId_key" ON "JobListing"("encoId");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentRouting_label_key" ON "DepartmentRouting"("label");
