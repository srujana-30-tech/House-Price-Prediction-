/**
 * Valuation Certificate Component
 * 
 * Displays the prediction result as an elegant appraisal certificate with:
 *  - Count-up price animation
 *  - Gold seal stamp animation
 *  - Certificate ID, date, model used
 *  - Print/PDF download button
 *  - Required disclaimer
 */

import { useEffect, useRef, useState } from 'react'
import { Printer, Award, Calendar, Cpu } from 'lucide-react'

function CountUp({ target, duration = 1500 }) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!target) return
    const start = Date.now()
    const startVal = 0

    const tick = () => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(startVal + eased * target))
      if (progress < 1) requestAnimationFrame(tick)
    }

    requestAnimationFrame(tick)
  }, [target, duration])

  return (
    <span className="font-mono text-5xl font-semibold text-espresso tabular-nums">
      ${value.toLocaleString()}
    </span>
  )
}

function GoldSeal({ animate }) {
  return (
    <div
      className={`relative ${animate ? 'seal-stamp' : ''}`}
      aria-hidden="true"
    >
      <svg width="80" height="80" viewBox="0 0 80 80">
        {/* Outer ring */}
        <circle cx="40" cy="40" r="37" fill="none"
                stroke="#C49A6C" strokeWidth="2" strokeDasharray="4 2"/>
        {/* Inner ring */}
        <circle cx="40" cy="40" r="30" fill="#C49A6C22"
                stroke="#C49A6C" strokeWidth="1.5"/>
        {/* Star */}
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45 - 90) * Math.PI / 180
          const r1 = 24, r2 = 18
          const x1 = 40 + r1 * Math.cos(a)
          const y1 = 40 + r1 * Math.sin(a)
          const a2 = (i * 45 - 90 + 22.5) * Math.PI / 180
          const x2 = 40 + r2 * Math.cos(a2)
          const y2 = 40 + r2 * Math.sin(a2)
          return <line key={i} x1="40" y1="40" x2={x1} y2={y1} stroke="#C49A6C" strokeWidth="1" opacity="0.6"/>
        })}
        {/* House icon */}
        <path d="M40 22 L28 32 h4 v14 h6 v-6 h4 v6 h6 V32 h4 Z"
              fill="#C49A6C" opacity="0.9"/>
        {/* CERTIFIED text */}
        <text x="40" y="58" textAnchor="middle"
              fontSize="5" fill="#3E2723" fontFamily="Georgia, serif"
              fontWeight="bold" letterSpacing="1">
          CERTIFIED
        </text>
      </svg>
    </div>
  )
}

export default function ValuationCertificate({ result, formData, onClose }) {
  const [sealed, setSealed] = useState(false)
  const certId = useRef(`HSAI-${Date.now().toString(36).toUpperCase()}`)
  const date   = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  })

  useEffect(() => {
    const t = setTimeout(() => setSealed(true), 400)
    return () => clearTimeout(t)
  }, [])

  const handlePrint = () => window.print()

  if (!result) return null

  const neighborhood = formData?.Neighborhood || 'Ames, Iowa'
  const yearBuilt    = formData?.YearBuilt    || '—'
  const qual         = formData?.OverallQual  || '—'
  const area         = formData?.GrLivArea    || '—'
  const bedrooms     = formData?.BedroomAbvGr || '—'

  return (
    <div className="card border-gold border-2 overflow-hidden print:shadow-none">
      {/* Header band */}
      <div className="bg-espresso text-white px-8 py-5 flex items-center justify-between">
        <div>
          <div className="font-serif text-sm text-gold/80 tracking-widest uppercase mb-1">
            Property Valuation Certificate
          </div>
          <div className="font-serif text-2xl font-semibold">
            HOMESCAPE AI
          </div>
        </div>
        <GoldSeal animate={sealed} />
      </div>

      {/* Body */}
      <div className="px-8 py-6">
        {/* Certificate ID & Date */}
        <div className="flex items-center justify-between mb-6 text-xs text-muted font-mono border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <Award size={12} />
            <span>Cert ID: {certId.current}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={12} />
            <span>{date}</span>
          </div>
        </div>

        {/* This certifies */}
        <p className="font-serif text-sm text-muted mb-2 italic">
          This certificate hereby estimates the market value of:
        </p>
        <div className="bg-bg rounded-xl px-6 py-4 mb-6">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {[
              ['Neighborhood',  neighborhood],
              ['Year Built',    yearBuilt],
              ['Overall Quality', `${qual}/10`],
              ['Living Area',   `${Number(area).toLocaleString()} sq ft`],
              ['Bedrooms',      bedrooms],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-border pb-1">
                <span className="text-muted">{k}</span>
                <span className="font-medium text-htext font-mono">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Price */}
        <div className="text-center py-4">
          <div className="text-sm text-muted mb-2 font-serif">
            Estimated Sale Price
          </div>
          <CountUp target={result.predicted_price} />
          <div className="text-xs text-muted mt-1 font-mono">USD</div>
        </div>

        {/* Model used */}
        <div className="flex items-center justify-center gap-2 mt-4 text-xs text-muted font-mono">
          <Cpu size={11} />
          <span>Model: {result.model_used}</span>
        </div>

        {/* Disclaimer */}
        <div className="mt-6 p-3 bg-gold/8 rounded-xl border border-gold/20 text-xs text-muted leading-relaxed">
          <strong className="text-htext">Disclaimer:</strong> {result.disclaimer}
        </div>
      </div>

      {/* Actions */}
      <div className="px-8 pb-6 flex gap-3 print:hidden">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 btn-outline text-sm py-2"
        >
          <Printer size={15} />
          Download / Print
        </button>
        {onClose && (
          <button onClick={onClose} className="btn-primary text-sm py-2">
            New Estimate
          </button>
        )}
      </div>
    </div>
  )
}
