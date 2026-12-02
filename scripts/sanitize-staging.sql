BEGIN;

DELETE FROM "JobApplication";
DELETE FROM "JobPosting";
DELETE FROM "CodingSubmission";
DELETE FROM "ChatMessage";
DELETE FROM "TechnicalAssessment";
DELETE FROM "InterviewSession";
DELETE FROM "UserLocationLog";
DELETE FROM "ResumeDiagnostic";

UPDATE "User"
SET email = 'user-' || id || '@example.invalid',
    password = '!disabled-staging-account!',
    name = 'Staging User',
    "avatarUrl" = NULL,
    "otpCode" = NULL,
    "otpExpiresAt" = NULL,
    bio = NULL,
    phone = NULL,
    education = NULL,
    "githubUrl" = NULL,
    "linkedinUrl" = NULL,
    "lastLat" = NULL,
    "lastLng" = NULL,
    "lastCity" = NULL,
    "lastCountry" = NULL,
    "isOnline" = false,
    "lastSeenAt" = NULL;

UPDATE "Company"
SET email = 'company-' || id || '@example.invalid',
    password = '!disabled-staging-account!',
    name = 'Staging Company',
    "logoUrl" = NULL,
    website = NULL,
    description = NULL,
    location = NULL;

UPDATE "Certificate"
SET "candidateName" = 'Staging User',
    "pdfUrl" = '/uploads/certificates/redacted.pdf';

COMMIT;