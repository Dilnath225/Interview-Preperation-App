-- DropForeignKey
ALTER TABLE "public"."UserLocationLog" DROP CONSTRAINT "UserLocationLog_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."InterviewSession" DROP CONSTRAINT "InterviewSession_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."InterviewQuestion" DROP CONSTRAINT "InterviewQuestion_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "public"."TechnicalAssessment" DROP CONSTRAINT "TechnicalAssessment_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."CodingSubmission" DROP CONSTRAINT "CodingSubmission_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."CodingSubmission" DROP CONSTRAINT "CodingSubmission_challengeId_fkey";

-- DropForeignKey
ALTER TABLE "public"."ResumeDiagnostic" DROP CONSTRAINT "ResumeDiagnostic_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."ChatMessage" DROP CONSTRAINT "ChatMessage_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Certificate" DROP CONSTRAINT "Certificate_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."JobPosting" DROP CONSTRAINT "JobPosting_companyId_fkey";

-- DropForeignKey
ALTER TABLE "public"."JobApplication" DROP CONSTRAINT "JobApplication_jobId_fkey";

-- DropForeignKey
ALTER TABLE "public"."JobApplication" DROP CONSTRAINT "JobApplication_userId_fkey";

-- DropTable
DROP TABLE "public"."User";

-- DropTable
DROP TABLE "public"."UserLocationLog";

-- DropTable
DROP TABLE "public"."InterviewSession";

-- DropTable
DROP TABLE "public"."InterviewQuestion";

-- DropTable
DROP TABLE "public"."CodingChallenge";

-- DropTable
DROP TABLE "public"."TechnicalAssessment";

-- DropTable
DROP TABLE "public"."CodingSubmission";

-- DropTable
DROP TABLE "public"."ResumeDiagnostic";

-- DropTable
DROP TABLE "public"."ChatMessage";

-- DropTable
DROP TABLE "public"."Certificate";

-- DropTable
DROP TABLE "public"."Company";

-- DropTable
DROP TABLE "public"."JobPosting";

-- DropTable
DROP TABLE "public"."JobApplication";

-- DropEnum
DROP TYPE "public"."Role";
