-- AlterEnum
ALTER TYPE "MultiplayerRaceType" ADD VALUE IF NOT EXISTS 'RANKED';

-- CreateEnum
CREATE TYPE "RewardActivityType" AS ENUM ('SOLO_TYPING_SESSION', 'MULTIPLAYER_RACE_COMPLETE', 'MULTIPLAYER_RACE_VICTORY', 'ESSAY_SUBMISSION', 'DAILY_PRACTICE_GOAL', 'SEVEN_DAY_STREAK', 'ACHIEVEMENT_UNLOCK', 'ADMIN_GRANT');

-- CreateTable
CREATE TABLE "PlayerProgression" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "totalXp" INTEGER NOT NULL DEFAULT 0,
    "credits" INTEGER NOT NULL DEFAULT 0,
    "practiceStreak" INTEGER NOT NULL DEFAULT 0,
    "lastPracticeDate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerProgression_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RewardGrant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityType" "RewardActivityType" NOT NULL,
    "activityId" TEXT NOT NULL,
    "xpGranted" INTEGER NOT NULL,
    "creditsGranted" INTEGER NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "RewardGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerCosmeticOwnership" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cosmeticId" TEXT NOT NULL,
    "acquiredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" TEXT NOT NULL DEFAULT 'purchase',

    CONSTRAINT "PlayerCosmeticOwnership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerLoadout" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "equippedVehicle" TEXT NOT NULL DEFAULT 'strike',
    "bodyPaintId" TEXT NOT NULL DEFAULT 'paint-midnight-black',
    "wheelStyleId" TEXT NOT NULL DEFAULT 'wheel-five-spoke',
    "wheelColorId" TEXT NOT NULL DEFAULT 'wheel-color-chrome',
    "liveryId" TEXT NOT NULL DEFAULT 'livery-none',
    "underglow" TEXT,
    "exhaustEffectId" TEXT,
    "boostTrailId" TEXT,
    "smokeColorId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerLoadout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerAchievementUnlock" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "achievementId" TEXT NOT NULL,
    "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "progress" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PlayerAchievementUnlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeGoalLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PracticeGoalLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompetitiveProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 1000.0,
    "provisionalMatchesRemaining" INTEGER NOT NULL DEFAULT 10,
    "rankedRacesCount" INTEGER NOT NULL DEFAULT 0,
    "rankedVictories" INTEGER NOT NULL DEFAULT 0,
    "rankedPodiums" INTEGER NOT NULL DEFAULT 0,
    "peakRating" DOUBLE PRECISION NOT NULL DEFAULT 1000.0,
    "division" TEXT NOT NULL DEFAULT 'GOLD',
    "winStreak" INTEGER NOT NULL DEFAULT 0,
    "bestWinStreak" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompetitiveProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompetitiveRatingHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "raceId" TEXT NOT NULL,
    "preRating" DOUBLE PRECISION NOT NULL,
    "postRating" DOUBLE PRECISION NOT NULL,
    "ratingDelta" DOUBLE PRECISION NOT NULL,
    "placementRank" INTEGER NOT NULL,
    "opponentsCount" INTEGER NOT NULL,
    "performanceScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompetitiveRatingHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlayerProgression_userId_key" ON "PlayerProgression"("userId");

-- CreateIndex
CREATE INDEX "PlayerProgression_userId_idx" ON "PlayerProgression"("userId");

-- CreateIndex
CREATE INDEX "RewardGrant_userId_idx" ON "RewardGrant"("userId");

-- CreateIndex
CREATE INDEX "RewardGrant_activityType_idx" ON "RewardGrant"("activityType");

-- CreateIndex
CREATE UNIQUE INDEX "RewardGrant_userId_activityType_activityId_key" ON "RewardGrant"("userId", "activityType", "activityId");

-- CreateIndex
CREATE INDEX "PlayerCosmeticOwnership_userId_idx" ON "PlayerCosmeticOwnership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerCosmeticOwnership_userId_cosmeticId_key" ON "PlayerCosmeticOwnership"("userId", "cosmeticId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerLoadout_userId_key" ON "PlayerLoadout"("userId");

-- CreateIndex
CREATE INDEX "PlayerLoadout_userId_idx" ON "PlayerLoadout"("userId");

-- CreateIndex
CREATE INDEX "PlayerAchievementUnlock_userId_idx" ON "PlayerAchievementUnlock"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerAchievementUnlock_userId_achievementId_key" ON "PlayerAchievementUnlock"("userId", "achievementId");

-- CreateIndex
CREATE INDEX "PracticeGoalLog_userId_idx" ON "PracticeGoalLog"("userId");

-- CreateIndex
CREATE INDEX "PracticeGoalLog_date_idx" ON "PracticeGoalLog"("date");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeGoalLog_userId_goalId_date_key" ON "PracticeGoalLog"("userId", "goalId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "CompetitiveProfile_userId_key" ON "CompetitiveProfile"("userId");

-- CreateIndex
CREATE INDEX "CompetitiveProfile_userId_idx" ON "CompetitiveProfile"("userId");

-- CreateIndex
CREATE INDEX "CompetitiveProfile_rating_idx" ON "CompetitiveProfile"("rating");

-- CreateIndex
CREATE INDEX "CompetitiveProfile_division_idx" ON "CompetitiveProfile"("division");

-- CreateIndex
CREATE INDEX "CompetitiveRatingHistory_userId_idx" ON "CompetitiveRatingHistory"("userId");

-- CreateIndex
CREATE INDEX "CompetitiveRatingHistory_raceId_idx" ON "CompetitiveRatingHistory"("raceId");

-- CreateIndex
CREATE INDEX "CompetitiveRatingHistory_createdAt_idx" ON "CompetitiveRatingHistory"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CompetitiveRatingHistory_userId_raceId_key" ON "CompetitiveRatingHistory"("userId", "raceId");

-- AddForeignKey
ALTER TABLE "PlayerProgression" ADD CONSTRAINT "PlayerProgression_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RewardGrant" ADD CONSTRAINT "RewardGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerCosmeticOwnership" ADD CONSTRAINT "PlayerCosmeticOwnership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerLoadout" ADD CONSTRAINT "PlayerLoadout_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerAchievementUnlock" ADD CONSTRAINT "PlayerAchievementUnlock_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeGoalLog" ADD CONSTRAINT "PracticeGoalLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitiveProfile" ADD CONSTRAINT "CompetitiveProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitiveRatingHistory" ADD CONSTRAINT "CompetitiveRatingHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
