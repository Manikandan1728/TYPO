export interface ParticipantSummary {
  participantId: string
  uniqueSubmittedOps: number
  acknowledgedOps: number
  acceptedOps: number
  pendingOps: number
  unresolvedOps: number
  explicitlyRejectedOps: number
  duplicateReplays: number
  retriedOps: number
  maxPendingQueue: number
  validatedCharacters: number
  incorrectInputs: number
  corrections: number
}

export interface AuthoritativeStats {
  validatedCursorIndex?: number
  incorrectInputs?: number
  corrections?: number
}

export class OperationLedger {
  constructor()
  recordUniqueSubmission(participantId: string, seq: number, scheduledAt?: number, sentAt?: number): void
  recordDuplicateReplay(participantId: string): void
  recordRetry(participantId: string, count?: number): void
  recordExplicitRejection(participantId: string, seq: number): void
  recordAckUpTo(participantId: string, acceptedSeq: number, ackedAt?: number): void
  updateAuthoritativeStats(participantId: string, stats: AuthoritativeStats): void
  getPendingCount(participantId: string): number
  getParticipantSummary(participantId: string): ParticipantSummary
  getAllSummaries(): Record<string, ParticipantSummary>
  assertZeroUnresolved(): void
}
