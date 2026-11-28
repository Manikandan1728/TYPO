import { useState, useEffect } from 'react'

interface QuickRaceSearchingProps {
  startedAt: number | null
  onCancel: () => void
}

export function QuickRaceSearching({ startedAt, onCancel }: QuickRaceSearchingProps) {
  const [elapsedSec, setElapsedSec] = useState<number>(0)

  useEffect(() => {
    if (!startedAt) return
    const update = () => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000))
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [startedAt])

  const getStageDescription = (sec: number) => {
    if (sec < 15) return 'Searching within optimal skill range (±15 WPM)...'
    if (sec < 30) return 'Broadening search horizon (±25 WPM)...'
    if (sec < 45) return 'Expanding matchmaking pool (±40 WPM)...'
    return 'Finding closest available Grand Prix drivers (±60 WPM)...'
  }

  return (
    <div
      data-testid="quick-race-searching-dialog"
      className="bg-[#151517] border border-[#2A2A2E] rounded-xl p-6 max-w-md w-full shadow-2xl text-center"
    >
      <div className="relative w-16 h-16 mx-auto mb-4">
        <div className="w-16 h-16 rounded-full border-2 border-lime-500/20 animate-ping absolute inset-0"></div>
        <div className="w-16 h-16 rounded-full border-2 border-t-lime-400 border-r-transparent border-b-lime-400 border-l-transparent animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center text-xs font-mono font-bold text-lime-400">
          {elapsedSec}s
        </div>
      </div>

      <h3 className="text-white text-base font-semibold tracking-wide font-display mb-1">
        Searching For Opponents
      </h3>
      <p className="text-xs text-[#999999] mb-4">
        {getStageDescription(elapsedSec)}
      </p>

      <div className="bg-[#1C1C1F] border border-[#2A2A2E] rounded-lg p-3 text-xs text-zinc-400 mb-5">
        <div className="flex justify-between items-center mb-1">
          <span>Queue Mode</span>
          <span className="text-white font-semibold">Casual Quick Race</span>
        </div>
        <div className="flex justify-between items-center">
          <span>Passage Length</span>
          <span className="text-lime-400 font-semibold capitalize">Standard (Medium)</span>
        </div>
      </div>

      <button
        data-testid="cancel-matchmaking-btn"
        onClick={onCancel}
        className="w-full py-2 bg-[#1C1C1F] hover:bg-zinc-800 text-zinc-300 hover:text-white border border-[#2A2A2E] text-xs font-semibold rounded-lg transition"
      >
        Cancel Search
      </button>
    </div>
  )
}
