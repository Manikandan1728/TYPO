/**
 * Independent Per-Participant Operation Ledger
 *
 * Uses collision-free composite keys (`${participantId}:${sequenceNumber}`) so
 * identical sequence numbers across participants never collide.
 * Distinguishes unique submitted operations, acknowledged/accepted outcomes,
 * explicit rejections, intentional duplicate replays, retries, and unresolved ops.
 */

export class OperationLedger {
  constructor() {
    this.participants = new Map()
  }

  _ensureParticipant(participantId) {
    if (!this.participants.has(participantId)) {
      this.participants.set(participantId, {
        participantId,
        uniqueOps: new Map(), // compositeKey -> { seq, status: 'pending'|'acknowledged'|'rejected', scheduledAt, sentAt, ackedAt }
        duplicateReplays: 0,
        retriedOps: 0,
        explicitlyRejectedOps: 0,
        maxPendingQueue: 0,
        validatedCharacters: 0,
        incorrectInputs: 0,
        corrections: 0,
      })
    }
    return this.participants.get(participantId)
  }

  _key(participantId, seq) {
    return `${participantId}:${seq}`
  }

  recordUniqueSubmission(participantId, seq, scheduledAt = Date.now(), sentAt = Date.now()) {
    const p = this._ensureParticipant(participantId)
    const key = this._key(participantId, seq)
    if (!p.uniqueOps.has(key)) {
      p.uniqueOps.set(key, {
        seq,
        status: 'pending',
        scheduledAt,
        sentAt,
        ackedAt: null,
      })
      const pendingCount = this.getPendingCount(participantId)
      if (pendingCount > p.maxPendingQueue) {
        p.maxPendingQueue = pendingCount
      }
    }
  }

  recordDuplicateReplay(participantId) {
    const p = this._ensureParticipant(participantId)
    p.duplicateReplays++
  }

  recordRetry(participantId, count = 1) {
    const p = this._ensureParticipant(participantId)
    p.retriedOps += count
  }

  recordExplicitRejection(participantId, seq) {
    const p = this._ensureParticipant(participantId)
    const key = this._key(participantId, seq)
    const entry = p.uniqueOps.get(key)
    if (entry && entry.status === 'pending') {
      entry.status = 'rejected'
      p.explicitlyRejectedOps++
    }
  }

  recordAckUpTo(participantId, acceptedSeq, ackedAt = Date.now()) {
    const p = this._ensureParticipant(participantId)
    for (const entry of p.uniqueOps.values()) {
      if (entry.seq <= acceptedSeq && entry.status === 'pending') {
        entry.status = 'acknowledged'
        entry.ackedAt = ackedAt
      }
    }
  }

  updateAuthoritativeStats(participantId, { validatedCursorIndex, incorrectInputs, corrections }) {
    const p = this._ensureParticipant(participantId)
    p.validatedCharacters = validatedCursorIndex
    p.incorrectInputs = incorrectInputs
    p.corrections = corrections
  }

  getPendingCount(participantId) {
    const p = this._ensureParticipant(participantId)
    let count = 0
    for (const entry of p.uniqueOps.values()) {
      if (entry.status === 'pending') count++
    }
    return count
  }

  getParticipantSummary(participantId) {
    const p = this._ensureParticipant(participantId)
    let acknowledgedOps = 0
    let pendingOps = 0
    let rejectedOps = 0

    for (const entry of p.uniqueOps.values()) {
      if (entry.status === 'acknowledged') acknowledgedOps++
      else if (entry.status === 'pending') pendingOps++
      else if (entry.status === 'rejected') rejectedOps++
    }

    return {
      participantId,
      uniqueSubmittedOps: p.uniqueOps.size,
      acknowledgedOps,
      acceptedOps: acknowledgedOps,
      pendingOps,
      unresolvedOps: pendingOps,
      explicitlyRejectedOps: rejectedOps,
      duplicateReplays: p.duplicateReplays,
      retriedOps: p.retriedOps,
      maxPendingQueue: p.maxPendingQueue,
      validatedCharacters: p.validatedCharacters,
      incorrectInputs: p.incorrectInputs,
      corrections: p.corrections,
    }
  }

  getAllSummaries() {
    const out = {}
    for (const id of this.participants.keys()) {
      out[id] = this.getParticipantSummary(id)
    }
    return out
  }

  assertZeroUnresolved() {
    for (const id of this.participants.keys()) {
      const summary = this.getParticipantSummary(id)
      if (summary.unresolvedOps > 0) {
        throw new Error(
          `UNRESOLVED_OPERATIONS: Participant ${id} has ${summary.unresolvedOps} unresolved operations out of ${summary.uniqueSubmittedOps} unique submitted.`,
        )
      }
    }
  }
}
