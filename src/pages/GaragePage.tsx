import { useEffect } from 'react'
import { useGarageStore } from '../features/garage/store/useGarageStore'
import { GarageCanvas, type CameraPreset } from '../features/garage/components/GarageCanvas'
import { GarageFallback2D } from '../features/garage/components/GarageFallback2D'
import { VEHICLE_CATALOG, getVehicle, isVehicleUnlocked } from '../features/garage/data/vehicleCatalog'
import {
  getCosmeticsByCategory,
  type CosmeticCategory,
} from '../features/garage/data/cosmeticCatalog'
import { isWebGLAvailable } from '../features/racing/renderer/utils/webglDetection'

const CATEGORIES: Array<{ key: CosmeticCategory | 'vehicle'; label: string; icon: string }> = [
  { key: 'vehicle', label: 'Vehicles', icon: '🏎️' },
  { key: 'body-paint', label: 'Paint', icon: '🎨' },
  { key: 'livery', label: 'Liveries', icon: '🏁' },
  { key: 'wheel-style', label: 'Rims', icon: '⚙️' },
  { key: 'wheel-color', label: 'Rim Finish', icon: '✨' },
  { key: 'underglow', label: 'Underglow', icon: '💡' },
  { key: 'exhaust-effect', label: 'Exhaust', icon: '🔥' },
  { key: 'boostTrail' as unknown as CosmeticCategory, label: 'Trails', icon: '⚡' },
  { key: 'smoke-color', label: 'Smoke', icon: '💨' },
]

export function GaragePage() {
  const {
    progression,
    ownedCosmeticIds,
    equippedLoadout,
    previewLoadout,
    unlockedVehicleIds,
    isSavingLoadout,
    isPurchasing,
    selectedCategory,
    selectedCosmeticId,
    selectedVehicleId,
    cameraPreset,
    autoRotate,
    use2DFallback,
    feedbackMessage,
    fetchGarageData,
    selectCategory,
    selectVehicle,
    selectCosmetic,
    previewCosmetic,
    resetPreview,
    saveLoadout,
    purchaseCosmetic,
    setCameraPreset,
    toggleAutoRotate,
    toggle2DFallback,
    clearFeedback,
  } = useGarageStore()

  useEffect(() => {
    fetchGarageData()
  }, [fetchGarageData])

  const webGLSupported = isWebGLAvailable()
  const render3D = webGLSupported && !use2DFallback

  // Current active vehicle info
  const activeVehicle = getVehicle(selectedVehicleId) ?? VEHICLE_CATALOG[0]

  // Cosmetics for selected category
  const categoryCosmetics =
    selectedCategory !== 'vehicle'
      ? getCosmeticsByCategory(selectedCategory as CosmeticCategory)
      : []

  // Check if preview differs from equipped
  const isDirty =
    previewLoadout.equippedVehicle !== equippedLoadout.equippedVehicle ||
    previewLoadout.bodyPaintId !== equippedLoadout.bodyPaintId ||
    previewLoadout.wheelStyleId !== equippedLoadout.wheelStyleId ||
    previewLoadout.wheelColorId !== equippedLoadout.wheelColorId ||
    previewLoadout.liveryId !== equippedLoadout.liveryId ||
    previewLoadout.underglow !== equippedLoadout.underglow ||
    previewLoadout.exhaustEffectId !== equippedLoadout.exhaustEffectId ||
    previewLoadout.boostTrailId !== equippedLoadout.boostTrailId ||
    previewLoadout.smokeColorId !== equippedLoadout.smokeColorId

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#FFFFFF] px-4 py-6 md:px-8 max-w-7xl mx-auto">
      {/* ── Top Header Bar ─────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#2A2A2E]">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-[#C6F432]">
            Motorsport Showroom · Phase 7
          </span>
          <h1 className="text-3xl font-display font-bold tracking-tight text-[#FFFFFF]">
            Garage & Customization
          </h1>
          <p className="text-sm text-[#999999] mt-0.5">
            Command your machine. Cosmetics are purely visual and provide zero competitive advantage.
          </p>
        </div>

        {/* Player Stats Widget */}
        <div className="flex items-center gap-3 bg-[#151517] px-4 py-2.5 rounded-lg border border-[#2A2A2E] self-start md:self-auto">
          {/* Level Badge */}
          <div className="flex flex-col items-center justify-center bg-[#0B0B0C] px-3 py-1 rounded border border-[#C6F432]/30">
            <span className="text-[10px] font-mono text-[#999999] uppercase">Level</span>
            <span className="text-lg font-mono font-bold text-[#C6F432]">
              {progression.level}
            </span>
          </div>

          {/* XP Progress Bar */}
          <div className="flex flex-col w-32 md:w-40">
            <div className="flex justify-between text-[11px] font-mono text-[#999999] mb-1">
              <span>{progression.xpInCurrentLevel} XP</span>
              <span>{progression.xpForNextLevel} XP</span>
            </div>
            <div className="w-full h-1.5 bg-[#1C1C1F] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C6F432] transition-all duration-300"
                style={{ width: `${progression.progressPercent}%` }}
              />
            </div>
          </div>

          {/* Credits Balance */}
          <div className="flex items-center gap-1.5 pl-3 border-l border-[#2A2A2E]">
            <span className="text-base text-[#FCD34D]">⚡</span>
            <div className="flex flex-col">
              <span className="text-[10px] font-mono text-[#999999] uppercase">Credits</span>
              <span className="text-sm font-mono font-bold text-[#FFFFFF]">
                {progression.credits.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Feedback Notification ──────────────────────────────────── */}
      {feedbackMessage && (
        <div
          className={`mt-4 p-3 rounded-lg flex items-center justify-between text-sm ${
            feedbackMessage.type === 'success'
              ? 'bg-[#C6F432]/10 border border-[#C6F432]/30 text-[#C6F432]'
              : feedbackMessage.type === 'error'
              ? 'bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444]'
              : 'bg-[#38BDF8]/10 border border-[#38BDF8]/30 text-[#38BDF8]'
          }`}
        >
          <span>{feedbackMessage.text}</span>
          <button
            onClick={clearFeedback}
            className="text-xs uppercase font-mono tracking-wider ml-4 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Main Showroom Grid ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Left: 3D / 2D Canvas Stage (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {/* Canvas Viewport */}
          <div className="w-full h-[440px] md:h-[500px]">
            {render3D ? (
              <GarageCanvas
                vehicleId={previewLoadout.equippedVehicle}
                bodyPaintId={previewLoadout.bodyPaintId}
                wheelStyleId={previewLoadout.wheelStyleId}
                wheelColorId={previewLoadout.wheelColorId}
                liveryId={previewLoadout.liveryId}
                underglow={previewLoadout.underglow}
                exhaustEffectId={previewLoadout.exhaustEffectId}
                autoRotate={autoRotate}
                cameraPreset={cameraPreset}
              />
            ) : (
              <GarageFallback2D
                vehicleId={previewLoadout.equippedVehicle}
                bodyPaintId={previewLoadout.bodyPaintId}
                wheelColorId={previewLoadout.wheelColorId}
                liveryId={previewLoadout.liveryId}
                underglow={previewLoadout.underglow}
              />
            )}
          </div>

          {/* Viewport Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-[#151517] rounded-lg border border-[#2A2A2E]">
            {/* Camera Presets */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-mono text-[#999999] px-2">Cam:</span>
              {(['isometric', 'front', 'side', 'rear', 'cinematic'] as CameraPreset[]).map(
                (preset) => (
                  <button
                    key={preset}
                    onClick={() => setCameraPreset(preset)}
                    className={`text-xs font-mono uppercase px-2 py-1 rounded transition-colors ${
                      cameraPreset === preset
                        ? 'bg-[#C6F432] text-[#0B0B0C] font-bold'
                        : 'text-[#999999] hover:bg-[#1C1C1F] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {preset}
                  </button>
                ),
              )}
            </div>

            {/* Quick Toggles */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleAutoRotate}
                className={`text-xs font-mono px-2 py-1 rounded border transition-colors ${
                  autoRotate
                    ? 'border-[#C6F432] text-[#C6F432] bg-[#C6F432]/10'
                    : 'border-[#2A2A2E] text-[#999999] hover:bg-[#1C1C1F]'
                }`}
              >
                Auto-Spin
              </button>

              <button
                onClick={toggle2DFallback}
                className={`text-xs font-mono px-2 py-1 rounded border transition-colors ${
                  use2DFallback
                    ? 'border-[#38BDF8] text-[#38BDF8] bg-[#38BDF8]/10'
                    : 'border-[#2A2A2E] text-[#999999] hover:bg-[#1C1C1F]'
                }`}
                title="Switch between WebGL 3D and 2D Sprint Schematic"
              >
                {use2DFallback ? '2D Active' : '3D WebGL'}
              </button>
            </div>
          </div>

          {/* Active Vehicle Info Card */}
          <div className="p-4 bg-[#151517] rounded-lg border border-[#2A2A2E]">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-[#C6F432] font-semibold">
                  {activeVehicle.rarity} · Lvl {activeVehicle.unlockLevel}
                </span>
                <h3 className="text-xl font-display font-bold text-[#FFFFFF]">
                  {activeVehicle.name}
                </h3>
              </div>
              <span className="text-xs italic text-[#999999]">{activeVehicle.tagline}</span>
            </div>
            <p className="text-xs text-[#999999] mt-2 leading-relaxed">
              {activeVehicle.description}
            </p>
          </div>
        </div>

        {/* Right: Customization & Store Panel (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Category Tabs */}
          <div className="flex flex-wrap gap-1 p-1 bg-[#151517] rounded-lg border border-[#2A2A2E]">
            {CATEGORIES.map(({ key, label, icon }) => (
              <button
                key={String(key)}
                onClick={() => selectCategory(key as CosmeticCategory | 'vehicle')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition-all ${
                  selectedCategory === key
                    ? 'bg-[#C6F432] text-[#0B0B0C] font-bold shadow-sm'
                    : 'text-[#999999] hover:text-[#FFFFFF] hover:bg-[#1C1C1F]'
                }`}
              >
                <span>{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Customization Items Grid */}
          <div className="bg-[#151517] rounded-lg border border-[#2A2A2E] p-4 flex-1 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2E] mb-3">
              <span className="text-xs font-mono uppercase text-[#999999]">
                {selectedCategory === 'vehicle' ? 'Vehicle Collection' : 'Cosmetic Options'}
              </span>
              <span className="text-xs font-mono text-[#999999]">
                {selectedCategory === 'vehicle'
                  ? `${unlockedVehicleIds.length}/${VEHICLE_CATALOG.length} Unlocked`
                  : `${categoryCosmetics.length} Items`}
              </span>
            </div>

            {/* Scrollable Items Container */}
            <div className="overflow-y-auto max-h-[360px] pr-1 space-y-2">
              {selectedCategory === 'vehicle' ? (
                // ── Vehicle Selector List ────────────────────────────
                VEHICLE_CATALOG.map((v) => {
                  const unlocked = isVehicleUnlocked(v.id, progression.level)
                  const isSelected = selectedVehicleId === v.id
                  const isEquipped = equippedLoadout.equippedVehicle === v.id

                  return (
                    <button
                      key={v.id}
                      onClick={() => selectVehicle(v.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition-all ${
                        isSelected
                          ? 'border-[#C6F432] bg-[#C6F432]/5'
                          : 'border-[#2A2A2E] bg-[#0B0B0C] hover:border-[#3F3F46]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full border border-white/20"
                          style={{ backgroundColor: v.defaultBodyColor }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-sm text-[#FFFFFF]">
                              {v.name}
                            </span>
                            {isEquipped && (
                              <span className="text-[10px] font-mono bg-[#C6F432]/20 text-[#C6F432] px-1.5 py-0.2 rounded">
                                EQUIPPED
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[#999999] capitalize">{v.rarity}</span>
                        </div>
                      </div>

                      <div>
                        {unlocked ? (
                          <span className="text-xs font-mono text-[#C6F432]">Unlocked</span>
                        ) : (
                          <span className="text-xs font-mono text-[#999999]">
                            Lvl {v.unlockLevel}
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })
              ) : (
                // ── Cosmetic Catalog Items List ─────────────────────
                categoryCosmetics.map((c) => {
                  const isOwned = ownedCosmeticIds.includes(c.id)
                  const isSelected = selectedCosmeticId === c.id
                  const canAfford = progression.credits >= c.unlock.creditCost
                  const levelSatisfied =
                    c.unlock.level === undefined || progression.level >= c.unlock.level

                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        selectCosmetic(c.id)
                        previewCosmetic(c)
                      }}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#C6F432] bg-[#C6F432]/5'
                          : 'border-[#2A2A2E] bg-[#0B0B0C] hover:border-[#3F3F46]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          {c.render.color && (
                            <div
                              className="w-3.5 h-3.5 rounded border border-white/20 shrink-0"
                              style={{ backgroundColor: c.render.color }}
                            />
                          )}
                          <div>
                            <span className="text-sm font-semibold text-[#FFFFFF] block">
                              {c.name}
                            </span>
                            <span className="text-[11px] text-[#999999] capitalize">
                              {c.rarity} · {c.description}
                            </span>
                          </div>
                        </div>

                        {/* Status / Purchase Button */}
                        <div className="shrink-0 ml-3">
                          {isOwned ? (
                            <span className="text-[11px] font-mono text-[#C6F432] bg-[#C6F432]/10 px-2 py-0.5 rounded border border-[#C6F432]/20">
                              Owned
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                if (canAfford && levelSatisfied) {
                                  purchaseCosmetic(c.id)
                                }
                              }}
                              disabled={!canAfford || !levelSatisfied || isPurchasing}
                              className={`text-xs font-mono px-3 py-1 rounded transition-colors ${
                                canAfford && levelSatisfied
                                  ? 'bg-[#FCD34D] text-[#0B0B0C] font-bold hover:bg-[#FBBF24]'
                                  : 'bg-[#1C1C1F] text-[#999999] cursor-not-allowed border border-[#2A2A2E]'
                              }`}
                            >
                              {c.unlock.creditCost > 0 ? `${c.unlock.creditCost} ⚡` : 'Free'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Bottom Action Footer */}
            <div className="pt-4 mt-auto border-t border-[#2A2A2E] flex items-center justify-between gap-3">
              <button
                onClick={resetPreview}
                disabled={!isDirty}
                className="text-xs font-mono text-[#999999] hover:text-[#FFFFFF] disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Reset Preview
              </button>

              <button
                onClick={() => saveLoadout()}
                disabled={!isDirty || isSavingLoadout}
                className={`text-xs font-mono uppercase font-bold px-5 py-2.5 rounded-lg transition-all ${
                  isDirty
                    ? 'bg-[#C6F432] text-[#0B0B0C] hover:opacity-90 shadow-md shadow-[#C6F432]/20'
                    : 'bg-[#1C1C1F] text-[#999999] cursor-not-allowed border border-[#2A2A2E]'
                }`}
              >
                {isSavingLoadout ? 'Saving...' : 'Equip Loadout'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
