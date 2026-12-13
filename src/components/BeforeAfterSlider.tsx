import { MoveHorizontal } from 'lucide-react'
import { useState } from 'react'

interface BeforeAfterSliderProps {
  beforeSrc: string
  afterSrc: string
  beforeLabel?: string
  afterLabel?: string
  heightClass?: string
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Current Condition (Before)',
  afterLabel = 'Conceptual Vision (After)',
  heightClass = 'h-72 sm:h-96',
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(52)

  return (
    <div className="group relative w-full overflow-hidden rounded-2xl border border-slate-900/10 bg-slate-900 shadow-md select-none">
      <div className={`relative w-full ${heightClass}`}>
        {/* After image (full width underneath) */}
        <img
          src={afterSrc}
          alt={afterLabel}
          className="h-full w-full object-cover"
          draggable={false}
        />

        {/* Before image clipped to slider position */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-slate-950/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-emerald-900/85 px-3 py-1 text-xs font-semibold text-amber-200 backdrop-blur-xs">
          {afterLabel}
        </span>

        {/* Divider line & thumb */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.45)]"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-slate-950 shadow-lg transition-transform group-hover:scale-105">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        {/* Accessible range control */}
        <input
          type="range"
          min={4}
          max={96}
          value={position}
          aria-label="Compare before and after civic transformation"
          onChange={(e) => setPosition(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </div>
  )
}
