/**
 * server/src/utils/metrics.ts
 * Lightweight In-Memory Operational Metrics for TYPO Server.
 * Zero external telemetry dependencies; safe bounded counters.
 */

interface ServerMetrics {
  startTime: number
  httpRequestsTotal: number
  httpErrorsTotal: number
  activeSockets: number
  activeRooms: number
  activeRaces: number
  aiRequestsTotal: number
  aiFallbacksTotal: number
  persistenceFailuresTotal: number
}

const metricsState: ServerMetrics = {
  startTime: Date.now(),
  httpRequestsTotal: 0,
  httpErrorsTotal: 0,
  activeSockets: 0,
  activeRooms: 0,
  activeRaces: 0,
  aiRequestsTotal: 0,
  aiFallbacksTotal: 0,
  persistenceFailuresTotal: 0,
}

export const metrics = {
  incHttpRequests: () => { metricsState.httpRequestsTotal++ },
  incHttpErrors: () => { metricsState.httpErrorsTotal++ },
  setActiveSockets: (count: number) => { metricsState.activeSockets = count },
  setActiveRooms: (count: number) => { metricsState.activeRooms = count },
  setActiveRaces: (count: number) => { metricsState.activeRaces = count },
  incAiRequests: () => { metricsState.aiRequestsTotal++ },
  incAiFallbacks: () => { metricsState.aiFallbacksTotal++ },
  incPersistenceFailures: () => { metricsState.persistenceFailuresTotal++ },

  getSnapshot: () => {
    const memory = process.memoryUsage()
    return {
      ...metricsState,
      uptimeSeconds: Math.floor((Date.now() - metricsState.startTime) / 1000),
      memory: {
        rssMb: Math.round((memory.rss / (1024 * 1024)) * 10) / 10,
        heapUsedMb: Math.round((memory.heapUsed / (1024 * 1024)) * 10) / 10,
        heapTotalMb: Math.round((memory.heapTotal / (1024 * 1024)) * 10) / 10,
      },
    }
  },
}
