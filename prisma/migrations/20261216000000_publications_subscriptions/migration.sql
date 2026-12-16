CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
ALTER TABLE "Publication" ADD COLUMN "category" TEXT, ADD COLUMN "isPremium" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "monthlyPriceCents" INTEGER, ADD COLUMN "yearlyPriceCents" INTEGER;
ALTER TABLE "Subscription" ALTER COLUMN "provider" SET DEFAULT 'preview', ADD COLUMN "targetType" TEXT NOT NULL DEFAULT 'platform', ADD COLUMN "writerId" TEXT, ADD COLUMN "publicationId" TEXT, ADD COLUMN "tier" TEXT NOT NULL DEFAULT 'free', ADD COLUMN "interval" TEXT NOT NULL DEFAULT 'monthly', ADD COLUMN "priceCents" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "commissionPercent" INTEGER NOT NULL DEFAULT 25;
CREATE TABLE "Submission" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "publicationId" TEXT NOT NULL,
    "submittedById" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "reviewedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);
-- Use enum type for status
ALTER TABLE "Submission" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Submission" ALTER COLUMN "status" TYPE "SubmissionStatus" USING ("status"::"SubmissionStatus");
ALTER TABLE "Submission" ALTER COLUMN "status" SET DEFAULT 'PENDING';
CREATE TABLE "PlatformSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
);
CREATE UNIQUE INDEX "Submission_postId_publicationId_key" ON "Submission"("postId", "publicationId");
CREATE INDEX "Submission_publicationId_status_idx" ON "Submission"("publicationId", "status");
CREATE INDEX "Submission_submittedById_status_idx" ON "Submission"("submittedById", "status");
CREATE INDEX "Subscription_writerId_status_idx" ON "Subscription"("writerId", "status");
CREATE INDEX "Subscription_publicationId_status_idx" ON "Subscription"("publicationId", "status");
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_writerId_fkey" FOREIGN KEY ("writerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
