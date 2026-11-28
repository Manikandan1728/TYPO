-- CreateEnum
CREATE TYPE "MultiplayerRaceType" AS ENUM ('PRIVATE_ROOM', 'MATCHMADE');

-- CreateEnum
CREATE TYPE "RacePersistenceStatus" AS ENUM ('PENDING', 'SAVING', 'SAVED', 'RETRYING', 'FAILED');

-- CreateEnum
CREATE TYPE "IntegrityStatus" AS ENUM ('SERVER_VALIDATED', 'UNVERIFIED_CLIENT', 'FLAGGED', 'INVALIDATED');

-- CreateTable
CREATE TABLE "MultiplayerRace" (
    "id" TEXT NOT NULL,
    "roomId" TEXT,
    "raceType" "MultiplayerRaceType" NOT NULL DEFAULT 'PRIVATE_ROOM',
    "passageId" TEXT NOT NULL,
    "passageTitle" TEXT NOT NULL,
    "passageAuthor" TEXT NOT NULL,
    "passageLength" TEXT NOT NULL,
    "passageWordCount" INTEGER NOT NULL,
    "passageText" TEXT NOT NULL,
    "totalParticipants" INTEGER NOT NULL,
    "finishedCount" INTEGER NOT NULL DEFAULT 0,
    "durationMs" DOUBLE PRECISION NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "persistenceStatus" "RacePersistenceStatus" NOT NULL DEFAULT 'SAVED',
    "persistenceError" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "MultiplayerRace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MultiplayerRaceParticipant" (
    "id" TEXT NOT NULL,
    "raceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "avatar" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "finishTimeMs" DOUBLE PRECISION NOT NULL,
    "grossWpm" DOUBLE PRECISION NOT NULL,
    "correctWpm" DOUBLE PRECISION NOT NULL,
    "netWpm" DOUBLE PRECISION NOT NULL,
    "accuracy" DOUBLE PRECISION NOT NULL,
    "totalInputs" INTEGER NOT NULL,
    "correctInputs" INTEGER NOT NULL,
    "incorrectInputs" INTEGER NOT NULL,
    "corrections" INTEGER NOT NULL,
    "isDNF" BOOLEAN NOT NULL DEFAULT false,
    "disqualifiedReason" TEXT,
    "integrityStatus" "IntegrityStatus" NOT NULL DEFAULT 'SERVER_VALIDATED',
    "cheatFlags" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MultiplayerRaceParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MultiplayerRace_startedAt_idx" ON "MultiplayerRace"("startedAt");

-- CreateIndex
CREATE INDEX "MultiplayerRace_completedAt_idx" ON "MultiplayerRace"("completedAt");

-- CreateIndex
CREATE INDEX "MultiplayerRace_raceType_idx" ON "MultiplayerRace"("raceType");

-- CreateIndex
CREATE INDEX "MultiplayerRaceParticipant_userId_idx" ON "MultiplayerRaceParticipant"("userId");

-- CreateIndex
CREATE INDEX "MultiplayerRaceParticipant_raceId_idx" ON "MultiplayerRaceParticipant"("raceId");

-- CreateIndex
CREATE INDEX "MultiplayerRaceParticipant_integrityStatus_idx" ON "MultiplayerRaceParticipant"("integrityStatus");

-- CreateIndex
CREATE INDEX "MultiplayerRaceParticipant_userId_correctWpm_idx" ON "MultiplayerRaceParticipant"("userId", "correctWpm");

-- CreateIndex
CREATE UNIQUE INDEX "MultiplayerRaceParticipant_raceId_userId_key" ON "MultiplayerRaceParticipant"("raceId", "userId");

-- AddForeignKey
ALTER TABLE "MultiplayerRaceParticipant" ADD CONSTRAINT "MultiplayerRaceParticipant_raceId_fkey" FOREIGN KEY ("raceId") REFERENCES "MultiplayerRace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MultiplayerRaceParticipant" ADD CONSTRAINT "MultiplayerRaceParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
