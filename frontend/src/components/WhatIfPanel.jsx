/**
 * What-If Renovation Simulator
 * Calls /api/what-if for each slider change and shows real price delta.
 */

import { useState, useCallback } from 'react'
import { TrendingUp, TrendingDown, Minus, Loader } from 'lucide-react'
import { whatIf } from '../lib/api'

const RENOVATIONS = [
  { field: 'OverallQual', label: 'Overall Quality', min: 1, max: 10, step: 1, unit: '/10' },
  { field: 'GarageCars',  label: 'Garage Capacity', min: 0, max: 4,  step: 1, unit: ' cars' },
  { field: 'GrLivArea',   label: 'Living Area',     min: 500, max: 4000, step: 100, unit: ' sqft' },
  { field: 'FullBath',    label: 'Full Bathrooms',  min: 0, max: 5,  step: 1, unit: '' },
  { field: 'TotalBsmtSF', label: 'Basement Area',   min: 0, max: 3000, step: 100, unit: ' sqft' },
]

function DeltaBadge({ delta }) {
  if (delta === null || delta === undefined) return null
  if (Math.abs(delta) < 1) return <span className="text-muted text-xs font-mono">±$0</span>

  const color = delta > 0 ? 'text-success' : 'text-error'
  const Icon  = delta > 0 ? TrendingUp : TrendingDown
  const sign  = delta > 0 ? '+' : ''

  return (
    <span className={`flex items-center gap-1 text-sm font-mono font-medium ${color}`}>
      <Icon size={13} />
      {sign}${Math.abs(delta).toLocaleString(undefined, { maximumFractionDigits: 0 })}
    </span>
  )
}

export default function WhatIfPanel({ baseFormData, basePrice }) {
  const [deltas,   setDeltas]   = useState({})
  const [loading,  setLoading]  = useState({})
  const [values,   setValues]   = useState(
    Object.fromEntries(RENOVATIONS.map(r => [r.field, baseFormData?.[r.field] ?? r.min]))
  )

  const handleChange = useCallback(async (field, newVal) => {
    setValues(v => ({ ...v, [field]: newVal }))
    setLoading(l => ({ ...l, [field]: true }))
    try {
      const res = await whatIf({
        base_house:    baseFormData,
        changed_field: field,
        new_value:     Number(newVal),
      })
      setDeltas(d => ({ ...d, [field]: res.delta }))
    } catch (e) {
      setDeltas(d => ({ ...d, [field]: null }))
    } finally {
      setLoading(l => ({ ...l, [field]: false }))
    }
  }, [baseFormData])

  // Sort deltas descending for bar chart
  const sortedDeltas = RENOVATIONS
    .map(r => ({ ...r, delta: deltas[r.field] ?? 0 }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))

  const maxDelta = Math.max(...sortedDeltas.map(r => Math.abs(r.delta)), 1)

  return (
    <div className="card p-6">
      <h3 className="font-serif text-xl font-semibold text-espresso mb-1">
        Renovation Simulator
      </h3>
      <p className="text-sm text-muted mb-5">
        Adjust sliders to see real price impact from the model.
      </p>

      {/* Sliders */}
      <div className="space-y-5">
        {RENOVATIONS.map(({ field, label, min, max, step, unit }) => (
          <div key={field}>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-htext">{label}</label>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-muted">
                  {values[field]}{unit}
                </span>
                {loading[field]
                  ? <Loader size={13} className="animate-spin text-muted" />
                  : <DeltaBadge delta={deltas[field]} />
                }
              </div>
            </div>
            <input
              type="range"
              min={min} max={max} step={step}
              value={values[field]}
              onChange={e => handleChange(field, e.target.value)}
              className="w-full accent-primary"
              aria-label={label}
            />
            <div className="flex justify-between text-xs text-muted mt-0.5">
              <span>{min}{unit}</span>
              <span>{max}{unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Impact bar chart */}
      {Object.keys(deltas).length > 0 && (
        <div className="mt-6 pt-5 border-t border-border">
          <h4 className="font-serif text-sm font-semibold text-espresso mb-3">
            Upgrade Impact
          </h4>
          <div className="space-y-2">
            {sortedDeltas.map(({ field, label, delta }) => (
              <div key={field} className="flex items-center gap-3">
                <div className="w-24 text-xs text-muted truncate">{label}</div>
                <div className="flex-1 relative h-5 bg-border/50 rounded-full overflow-hidden">
                  <div
                    className={`absolute top-0 h-full rounded-full transition-all duration-300 ${
                      delta >= 0 ? 'bg-success/60 left-1/2' : 'bg-error/60 right-1/2'
                    }`}
                    style={{ width: `${(Math.abs(delta) / maxDelta) * 50}%` }}
                  />
                </div>
                <div className="w-20 text-right">
                  <DeltaBadge delta={delta} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
