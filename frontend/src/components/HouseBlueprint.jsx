/**
 * Live House Blueprint SVG Component
 * 
 * Updates in real-time as the user edits the form:
 *  - Floors stack with floor count
 *  - Garage bay appears with garage capacity  
 *  - Basement shown under house
 *  - Roof/window upgrades with OverallQual
 *  - Footprint scales with living area
 *  - Year built plaque
 */

import { useMemo } from 'react'

const PALETTE = {
  primary:  '#795548',
  espresso: '#3E2723',
  gold:     '#C49A6C',
  bg:       '#F5F0E8',
  card:     '#FFFCF7',
  muted:    '#78716C',
}

export default function HouseBlueprint({ formData = {} }) {
  const {
    GrLivArea    = 1500,
    OverallQual  = 5,
    GarageCars   = 2,
    TotalBsmtSF  = 500,
    HouseStyle   = '1Story',
    YearBuilt    = 1990,
    FullBath     = 2,
    BedroomAbvGr = 3,
  } = formData

  // Compute blueprint dimensions from form values
  const dims = useMemo(() => {
    const areaScale = Math.sqrt(Math.max(GrLivArea, 400) / 1500)
    const baseW     = Math.round(120 + areaScale * 50)   // 120–170px wide
    const floors    = HouseStyle?.includes('2Story') ? 2 :
                      HouseStyle?.includes('1.5') ? 1.5 : 1
    const baseH     = Math.round(50 + floors * 35)        // height per floor
    const bsmtH     = TotalBsmtSF > 0 ? Math.min(Math.round(TotalBsmtSF / 60), 30) : 0
    const garageW   = GarageCars > 0 ? Math.min(Math.round(GarageCars * 20 + 20), 70) : 0
    const qual      = Math.min(Math.max(OverallQual, 1), 10)
    const roofH     = Math.round(20 + qual * 2)

    return { baseW, baseH, bsmtH, garageW, floors, qual, roofH }
  }, [GrLivArea, OverallQual, GarageCars, TotalBsmtSF, HouseStyle])

  const svgW = 320
  const svgH = 220
  const cx   = svgW / 2 - (dims.garageW > 0 ? dims.garageW / 2 : 0)

  // House body positions
  const houseLeft  = cx - dims.baseW / 2
  const houseRight = cx + dims.baseW / 2
  const houseTop   = svgH - 30 - dims.bsmtH - dims.baseH - dims.roofH
  const houseBot   = svgH - 30 - dims.bsmtH

  // Roof peak
  const roofPeakX  = cx
  const roofPeakY  = houseTop

  // Window detail — improves with quality
  const windowCount = dims.qual >= 7 ? 3 : dims.qual >= 4 ? 2 : 1
  const doorW = 18
  const doorH = 26

  // Stroke width based on quality
  const strokeW = dims.qual >= 7 ? 1.5 : 1

  return (
    <div className="relative w-full" aria-label="Live house blueprint illustration">
      {/* Blueprint paper background */}
      <div className="rounded-2xl border border-border overflow-hidden"
           style={{ background: '#F5F0E8' }}>
        
        {/* Title bar */}
        <div className="px-4 py-2 border-b border-border flex items-center justify-between">
          <span className="font-mono text-xs text-muted uppercase tracking-widest">
            Live Blueprint
          </span>
          <span className="font-mono text-xs text-gold">
            Qual: {OverallQual}/10
          </span>
        </div>

        {/* SVG Canvas */}
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full"
          style={{ maxHeight: 220 }}
        >
          {/* Grid lines (blueprint texture) */}
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none"
                    stroke={PALETTE.primary} strokeWidth="0.3" opacity="0.2"/>
            </pattern>
          </defs>
          <rect width={svgW} height={svgH} fill="url(#grid)" />

          {/* Ground line */}
          <line
            x1="10" y1={svgH - 30}
            x2={svgW - 10} y2={svgH - 30}
            stroke={PALETTE.muted} strokeWidth="1" opacity="0.4"
          />

          {/* ── BASEMENT ── */}
          {dims.bsmtH > 0 && (
            <g opacity="0.7">
              <rect
                x={houseLeft + 5}
                y={houseBot}
                width={dims.baseW - 10}
                height={dims.bsmtH}
                fill={PALETTE.bg}
                stroke={PALETTE.primary}
                strokeWidth={strokeW}
                strokeDasharray="4 2"
              />
              <text
                x={cx} y={houseBot + dims.bsmtH / 2 + 4}
                textAnchor="middle"
                fontSize="8"
                fill={PALETTE.muted}
                fontFamily="JetBrains Mono, monospace"
              >
                BSMT
              </text>
            </g>
          )}

          {/* ── HOUSE BODY ── */}
          <rect
            x={houseLeft}
            y={houseTop}
            width={dims.baseW}
            height={dims.baseH}
            fill={PALETTE.card}
            stroke={PALETTE.espresso}
            strokeWidth={strokeW}
          />

          {/* Floor division (2-story) */}
          {dims.floors >= 2 && (
            <line
              x1={houseLeft} y1={houseTop + dims.baseH / 2}
              x2={houseRight} y2={houseTop + dims.baseH / 2}
              stroke={PALETTE.primary} strokeWidth="0.8" strokeDasharray="3 3"
            />
          )}

          {/* ── ROOF ── */}
          <polygon
            points={`${houseLeft},${houseTop} ${roofPeakX},${roofPeakY - dims.roofH} ${houseRight},${houseTop}`}
            fill={dims.qual >= 7 ? '#C49A6C22' : '#79554822'}
            stroke={PALETTE.espresso}
            strokeWidth={strokeW}
          />

          {/* Chimney for high quality */}
          {dims.qual >= 7 && (
            <rect
              x={cx + dims.baseW * 0.2}
              y={roofPeakY - dims.roofH - 15}
              width={12} height={16}
              fill={PALETTE.card}
              stroke={PALETTE.espresso}
              strokeWidth={strokeW}
            />
          )}

          {/* ── WINDOWS ── */}
          {Array.from({ length: windowCount }).map((_, i) => {
            const spacing = dims.baseW / (windowCount + 1)
            const wx = houseLeft + spacing * (i + 1) - 8
            const wy = houseTop + 10
            return (
              <g key={i}>
                <rect x={wx} y={wy} width={16} height={14}
                      fill={dims.qual >= 7 ? '#C49A6C33' : '#FFFCF7'}
                      stroke={PALETTE.primary} strokeWidth={strokeW}/>
                {/* Window cross */}
                <line x1={wx+8} y1={wy} x2={wx+8} y2={wy+14}
                      stroke={PALETTE.primary} strokeWidth="0.6"/>
                <line x1={wx} y1={wy+7} x2={wx+16} y2={wy+7}
                      stroke={PALETTE.primary} strokeWidth="0.6"/>
              </g>
            )
          })}

          {/* ── DOOR ── */}
          <rect
            x={cx - doorW / 2}
            y={houseBot - doorH}
            width={doorW} height={doorH}
            fill={dims.qual >= 6 ? '#C49A6C33' : PALETTE.card}
            stroke={PALETTE.espresso}
            strokeWidth={strokeW}
          />
          {/* Door knob */}
          <circle
            cx={cx + doorW / 2 - 4}
            cy={houseBot - doorH / 2}
            r="2"
            fill={PALETTE.gold}
          />

          {/* Steps */}
          <rect
            x={cx - 14} y={houseBot}
            width={28} height={5}
            fill={PALETTE.bg}
            stroke={PALETTE.primary} strokeWidth="0.8"
          />

          {/* ── GARAGE ── */}
          {dims.garageW > 0 && (
            <g>
              <rect
                x={houseRight}
                y={houseBot - 40}
                width={dims.garageW} height={40}
                fill={PALETTE.card}
                stroke={PALETTE.primary}
                strokeWidth={strokeW}
              />
              {/* Garage door */}
              <rect
                x={houseRight + 4}
                y={houseBot - 34}
                width={dims.garageW - 8} height={28}
                fill={PALETTE.bg}
                stroke={PALETTE.primary}
                strokeWidth="0.8"
              />
              {/* Garage door lines */}
              {[0.33, 0.66].map(f => (
                <line key={f}
                  x1={houseRight + 4} y1={houseBot - 34 + 28 * f}
                  x2={houseRight + dims.garageW - 4} y2={houseBot - 34 + 28 * f}
                  stroke={PALETTE.primary} strokeWidth="0.5"
                />
              ))}
              {/* Garage roof */}
              <polygon
                points={`${houseRight},${houseBot - 40} ${houseRight + dims.garageW / 2},${houseBot - 50} ${houseRight + dims.garageW},${houseBot - 40}`}
                fill="#79554811"
                stroke={PALETTE.primary}
                strokeWidth="0.8"
              />
              {/* Car count label */}
              <text
                x={houseRight + dims.garageW / 2}
                y={houseBot - 10}
                textAnchor="middle"
                fontSize="7"
                fill={PALETTE.muted}
                fontFamily="JetBrains Mono, monospace"
              >
                {GarageCars} CAR
              </text>
            </g>
          )}

          {/* ── YEAR PLAQUE ── */}
          <g>
            <rect
              x={houseLeft + 4} y={houseTop + 2}
              width={42} height={13}
              rx="2"
              fill={PALETTE.espresso} opacity="0.8"
            />
            <text
              x={houseLeft + 25} y={houseTop + 11}
              textAnchor="middle"
              fontSize="7"
              fill={PALETTE.gold}
              fontFamily="JetBrains Mono, monospace"
            >
              EST. {YearBuilt}
            </text>
          </g>

          {/* ── DIMENSION LABELS ── */}
          <text
            x={cx} y={svgH - 12}
            textAnchor="middle"
            fontSize="8"
            fill={PALETTE.muted}
            fontFamily="JetBrains Mono, monospace"
          >
            {GrLivArea?.toLocaleString()} sq ft  ·  {BedroomAbvGr} bed  ·  {FullBath} bath
          </text>
        </svg>

        {/* Stats strip */}
        <div className="px-4 py-2 border-t border-border grid grid-cols-3 gap-2 text-center">
          {[
            { label: 'Quality', value: `${OverallQual}/10` },
            { label: 'Year', value: YearBuilt },
            { label: 'Garage', value: GarageCars > 0 ? `${GarageCars} car` : 'None' },
          ].map(({ label, value }) => (
            <div key={label}>
              <div className="font-mono text-xs text-muted">{label}</div>
              <div className="font-mono text-sm text-espresso font-medium">{value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
