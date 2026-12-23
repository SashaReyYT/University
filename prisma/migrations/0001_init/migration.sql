-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('DRAFT', 'VERIFIED', 'CONFLICT');

-- CreateTable
CREATE TABLE "Country" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "flagEmoji" TEXT,

    CONSTRAINT "Country_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Language" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Language_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Field" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Field_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "University" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nativeName" TEXT,
    "countryCode" TEXT NOT NULL,
    "city" TEXT,
    "type" TEXT,
    "website" TEXT,
    "foundedYear" INTEGER,
    "description" TEXT,
    "descriptionUk" TEXT,
    "rankingWorld" INTEGER,
    "rankingNational" INTEGER,
    "rankingYear" INTEGER,
    "dormitoryAvailable" BOOLEAN,
    "dormCostEurPerMonth" DECIMAL(12,2),
    "avgLivingCostEurPerMonth" DECIMAL(12,2),
    "internationalOfficeSupport" BOOLEAN,
    "erasmusExchange" BOOLEAN,
    "image" TEXT,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "University_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Program" (
    "id" TEXT NOT NULL,
    "universityId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleUk" TEXT,
    "nativeTitle" TEXT,
    "degreeLevel" TEXT,
    "fieldOfStudy" TEXT,
    "subField" TEXT,
    "languageCode" TEXT,
    "durationMonths" INTEGER,
    "studyMode" TEXT,
    "officialProgrammeUrl" TEXT,
    "highlights" JSONB,
    "highlightsUk" JSONB,
    "careerOutcomes" JSONB,
    "careerOutcomesUk" JSONB,
    "grade11Advice" TEXT,
    "grade11AdviceUk" TEXT,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "Program_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Requirement" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "academicYear" INTEGER NOT NULL,
    "applicantCategory" TEXT NOT NULL,
    "tuitionPerYear" DECIMAL(12,2),
    "currency" CHAR(3),
    "freeIfStudiedInLocalLanguage" BOOLEAN,
    "feeConditions" TEXT,
    "applicationOpens" DATE,
    "applicationDeadline" DATE,
    "admissionsExamType" TEXT,
    "requiresNMT" BOOLEAN,
    "minGpaRequired" DECIMAL(65,30),
    "gradingScale" TEXT,
    "minNmtScore" INTEGER,
    "acceptsSat" BOOLEAN,
    "minSatScore" INTEGER,
    "admissionDifficultyTier" TEXT,
    "languageCode" TEXT,
    "minLanguageLevel" TEXT,
    "notes" TEXT,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "Requirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSource" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "evidenceFor" TEXT NOT NULL,
    "verifiedAt" TIMESTAMPTZ,
    "lastSyncAt" TIMESTAMPTZ,
    "academicYear" INTEGER,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',
    "universityId" TEXT,
    "programId" TEXT,
    "requirementId" TEXT,

    CONSTRAINT "DataSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentProfile" (
    "ownerId" UUID NOT NULL,
    "name" TEXT,
    "countryOfOrigin" TEXT,
    "gradingScale" TEXT,
    "subjectGrades" JSONB,
    "profileScore" DECIMAL(65,30),
    "educationStage" TEXT,
    "degreeLevel" TEXT,
    "fieldOfStudy" TEXT,
    "subInterests" JSONB,
    "schoolGpa" DECIMAL(65,30),
    "nmtStatus" TEXT,
    "nmtScore" INTEGER,
    "satStatus" TEXT,
    "satScore" INTEGER,
    "languages" JSONB,
    "targetCountries" JSONB,
    "universityTypePreference" TEXT,
    "maxTuitionEur" DECIMAL(12,2),
    "monthlyLivingBudgetEur" DECIMAL(12,2),
    "priorities" JSONB,

    CONSTRAINT "StudentProfile_pkey" PRIMARY KEY ("ownerId")
);

-- CreateTable
CREATE TABLE "Favourite" (
    "id" TEXT NOT NULL,
    "ownerId" UUID NOT NULL,
    "programId" TEXT NOT NULL,
    "savedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT,
    "userNotes" TEXT,
    "notes" TEXT,
    "targetSubmissionDate" DATE,

    CONSTRAINT "Favourite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_LanguageToUniversity" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_LanguageToUniversity_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "University_countryCode_idx" ON "University"("countryCode");

-- CreateIndex
CREATE INDEX "Program_universityId_idx" ON "Program"("universityId");

-- CreateIndex
CREATE INDEX "Program_fieldOfStudy_idx" ON "Program"("fieldOfStudy");

-- CreateIndex
CREATE UNIQUE INDEX "Requirement_programId_academicYear_applicantCategory_key" ON "Requirement"("programId", "academicYear", "applicantCategory");

-- CreateIndex
CREATE INDEX "DataSource_programId_idx" ON "DataSource"("programId");

-- CreateIndex
CREATE INDEX "DataSource_requirementId_idx" ON "DataSource"("requirementId");

-- CreateIndex
CREATE INDEX "DataSource_universityId_idx" ON "DataSource"("universityId");

-- CreateIndex
CREATE UNIQUE INDEX "Favourite_ownerId_programId_key" ON "Favourite"("ownerId", "programId");

-- CreateIndex
CREATE INDEX "_LanguageToUniversity_B_index" ON "_LanguageToUniversity"("B");

-- AddForeignKey
ALTER TABLE "University" ADD CONSTRAINT "University_countryCode_fkey" FOREIGN KEY ("countryCode") REFERENCES "Country"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Program" ADD CONSTRAINT "Program_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "University"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Program" ADD CONSTRAINT "Program_fieldOfStudy_fkey" FOREIGN KEY ("fieldOfStudy") REFERENCES "Field"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Program" ADD CONSTRAINT "Program_languageCode_fkey" FOREIGN KEY ("languageCode") REFERENCES "Language"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_languageCode_fkey" FOREIGN KEY ("languageCode") REFERENCES "Language"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataSource" ADD CONSTRAINT "DataSource_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "University"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataSource" ADD CONSTRAINT "DataSource_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataSource" ADD CONSTRAINT "DataSource_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "Requirement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favourite" ADD CONSTRAINT "Favourite_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LanguageToUniversity" ADD CONSTRAINT "_LanguageToUniversity_A_fkey" FOREIGN KEY ("A") REFERENCES "Language"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LanguageToUniversity" ADD CONSTRAINT "_LanguageToUniversity_B_fkey" FOREIGN KEY ("B") REFERENCES "University"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DataSource" ADD CONSTRAINT "single_target"
    CHECK (num_nonnulls("universityId", "programId", "requirementId") = 1),
    ADD CONSTRAINT "verified_date" CHECK (status <> 'VERIFIED' OR "verifiedAt" IS NOT NULL);

ALTER TABLE "Requirement" ADD CONSTRAINT "valid_fee"
    CHECK ("tuitionPerYear" IS NULL OR ("tuitionPerYear" >= 0 AND currency IS NOT NULL));

-- All access goes through the server. No public Data API policies.
ALTER TABLE "Country" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Field" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Language" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_LanguageToUniversity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "University" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Program" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Requirement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DataSource" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StudentProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Favourite" ENABLE ROW LEVEL SECURITY;
