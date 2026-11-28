import { describe, it, expect } from 'vitest'
import { OperationLedger } from '../../scripts/lib/operationLedger.js'

describe('OperationLedger Telemetry Accounting Suite', () => {
  it('1. keeps identical sequence numbers from different racers isolated', () => {
    const ledger = new OperationLedger()
    ledger.recordUniqueSubmission('racer-A', 1)
    ledger.recordUniqueSubmission('racer-A', 2)
    ledger.recordUniqueSubmission('racer-B', 1)
    ledger.recordUniqueSubmission('racer-B', 2)

    expect(ledger.getParticipantSummary('racer-A').uniqueSubmittedOps).toBe(2)
    expect(ledger.getParticipantSummary('racer-B').uniqueSubmittedOps).toBe(2)
    expect(ledger.getPendingCount('racer-A')).toBe(2)
    expect(ledger.getPendingCount('racer-B')).toBe(2)
  })

  it('2. Racer A acknowledgements cannot clear Racer B operations', () => {
    const ledger = new OperationLedger()
    ledger.recordUniqueSubmission('racer-A', 1)
    ledger.recordUniqueSubmission('racer-B', 1)
    ledger.recordUniqueSubmission('racer-B', 2)

    ledger.recordAckUpTo('racer-A', 10)

    expect(ledger.getParticipantSummary('racer-A').pendingOps).toBe(0)
    expect(ledger.getParticipantSummary('racer-A').acknowledgedOps).toBe(1)
    expect(ledger.getParticipantSummary('racer-B').pendingOps).toBe(2)
    expect(ledger.getParticipantSummary('racer-B').acknowledgedOps).toBe(0)
  })

  it('3. Racer B acknowledgements correctly clear Racer B operations', () => {
    const ledger = new OperationLedger()
    ledger.recordUniqueSubmission('racer-B', 1)
    ledger.recordUniqueSubmission('racer-B', 2)
    ledger.recordUniqueSubmission('racer-B', 3)

    ledger.recordAckUpTo('racer-B', 2)
    const summary = ledger.getParticipantSummary('racer-B')
    expect(summary.acknowledgedOps).toBe(2)
    expect(summary.pendingOps).toBe(1)
    expect(summary.unresolvedOps).toBe(1)
  })

  it('4. duplicate acknowledgements and duplicate replays are idempotent', () => {
    const ledger = new OperationLedger()
    ledger.recordUniqueSubmission('racer-A', 1)
    ledger.recordUniqueSubmission('racer-A', 2)
    ledger.recordDuplicateReplay('racer-A')

    ledger.recordAckUpTo('racer-A', 2)
    ledger.recordAckUpTo('racer-A', 2) // duplicate ack

    const summary = ledger.getParticipantSummary('racer-A')
    expect(summary.uniqueSubmittedOps).toBe(2)
    expect(summary.acknowledgedOps).toBe(2)
    expect(summary.duplicateReplays).toBe(1)
    expect(summary.unresolvedOps).toBe(0)
  })

  it('5. accurately reports unresolved operations and fails assertZeroUnresolved', () => {
    const ledger = new OperationLedger()
    ledger.recordUniqueSubmission('racer-A', 1)
    ledger.recordUniqueSubmission('racer-B', 1)
    ledger.recordUniqueSubmission('racer-B', 2)
    ledger.recordAckUpTo('racer-A', 1)
    ledger.recordAckUpTo('racer-B', 1)

    expect(() => ledger.assertZeroUnresolved()).toThrow(/UNRESOLVED_OPERATIONS/)
  })
})
