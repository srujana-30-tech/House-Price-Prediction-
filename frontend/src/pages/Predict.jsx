/**
 * Predict Page — Property Valuation Form
 * Fixed: empty-input → 0 bug, payload mapping, 422 error display, validation
 */

import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader, AlertCircle, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react'

import { predict, getSchema } from '../lib/api'
import { useApi } from '../hooks/useApi'
import { usePredictionHistory } from '../hooks/usePredictionHistory'

import HouseBlueprint from '../components/HouseBlueprint'
import ValuationCertificate from '../components/ValuationCertificate'
import WhatIfPanel from '../components/WhatIfPanel'

// Human-readable labels for quality codes
const QUAL_LABELS = {
  Ex: 'Excellent', Gd: 'Good', TA: 'Average / Typical',
  Fa: 'Fair', Po: 'Poor',
  Y: 'Yes', N: 'No',
}

// ─── Collapsible form section ──────────────────────────────────────────────
function FormSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="card mb-4 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-bg/50 transition-colors"
      >
        <span className="font-serif font-semibold text-espresso">{title}</span>
        {open ? <ChevronUp size={16} className="text-muted"/> : <ChevronDown size={16} className="text-muted"/>}
      </button>
      {open && <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>}
    </div>
  )
}

// ─── Number input — prevents empty string from becoming 0 ─────────────────
function FieldNumber({ id, label, min, max, step = 1, isFloat = false, value, onChange, hint, required }) {
  // Keep raw string in local state so user can clear and retype
  const [raw, setRaw] = useState(value === null || value === undefined ? '' : String(value))

  // Sync when parent resets form
  useEffect(() => {
    setRaw(value === null || value === undefined ? '' : String(value))
  }, [value])

  const handleChange = (e) => {
    const str = e.target.value
    setRaw(str)
    if (str === '' || str === '-') {
      onChange(null) // null means "not provided" — backend fills with training default
      return
    }
    const num = isFloat ? parseFloat(str) : parseInt(str, 10)
    onChange(isNaN(num) ? null : num)
  }

  const handleBlur = () => {
    // On blur: clamp to [min, max] if a value was entered
    if (raw === '' || raw === null) return
    const num = isFloat ? parseFloat(raw) : parseInt(raw, 10)
    if (!isNaN(num)) {
      const clamped = Math.min(Math.max(num, min ?? -Infinity), max ?? Infinity)
      setRaw(String(clamped))
      onChange(clamped)
    }
  }

  const isEmpty = raw === '' || raw === null || raw === undefined
  const borderClass = required && isEmpty ? 'border-error/50 focus:border-error' : ''

  return (
    <div>
      <label htmlFor={id} className="form-label">
        {label}{required && <span className="text-error ml-0.5">*</span>}
      </label>
      <input
        id={id}
        type="number"
        min={min} max={max} step={isFloat ? 0.5 : step}
        value={raw}
        onChange={handleChange}
        onBlur={handleBlur}
        className={`form-input ${borderClass}`}
        placeholder={`${min ?? ''}–${max ?? ''}`}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && <p id={`${id}-hint`} className="text-xs text-muted mt-1">{hint}</p>}
      {required && isEmpty && (
        <p className="text-xs text-error mt-1">Required field</p>
      )}
    </div>
  )
}

// ─── Select / dropdown ─────────────────────────────────────────────────────
function FieldSelect({ id, label, categories, value, onChange, hint }) {
  return (
    <div>
      <label htmlFor={id} className="form-label">{label}</label>
      <select
        id={id} value={value || ''}
        onChange={e => onChange(e.target.value || null)}
        className="form-input"
        aria-describedby={hint ? `${id}-hint` : undefined}
      >
        <option value="">— select —</option>
        {(categories || []).map(c => (
          <option key={c} value={c}>{QUAL_LABELS[c] || c}</option>
        ))}
      </select>
      {hint && <p id={`${id}-hint`} className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  )
}

// ─── Default form values: match schema medians/modes exactly ───────────────
// All required fields pre-filled so form is submittable immediately.
// Null = "let backend decide" (uses training default).
const DEFAULTS = {
  OverallQual:  6,
  GrLivArea:    1461,
  LotArea:      9475,
  BedroomAbvGr: 3,
  FullBath:     2,
  HalfBath:     0,
  TotRmsAbvGrd: 6,
  YearBuilt:    1973,
  YearRemodAdd: 1994,
  GarageCars:   2,
  GarageArea:   480,
  TotalBsmtSF:  991,
  '1stFlrSF':   1086,
  '2ndFlrSF':   0,
  OpenPorchSF:  25,
  Neighborhood: 'NAmes',
  HouseStyle:   '1Story',
  BldgType:     '1Fam',
  KitchenQual:  'TA',
  ExterQual:    'TA',
  CentralAir:   'Y',
  Foundation:   'PConc',
  MSSubClass:   50,
}

// ─── Validation: return list of error strings ──────────────────────────────
function validateForm(form) {
  const errors = []
  if (!form.OverallQual || form.OverallQual < 1 || form.OverallQual > 10)
    errors.push('Overall Quality must be between 1 and 10.')
  if (!form.GrLivArea || form.GrLivArea < 300)
    errors.push('Living Area must be at least 300 sq ft.')
  if (!form.LotArea || form.LotArea < 1300)
    errors.push('Lot Area must be at least 1,300 sq ft.')
  if (form.TotRmsAbvGrd !== null && form.TotRmsAbvGrd < 2)
    errors.push('Total Rooms must be at least 2.')
  if (form.YearBuilt && form.YearRemodAdd && form.YearRemodAdd < form.YearBuilt)
    errors.push('Year Remodeled cannot be before Year Built.')
  return errors
}

// ─── Build the exact payload the backend expects ───────────────────────────
// Removes null values (backend will use training defaults for missing fields).
// Sends 1stFlrSF and 2ndFlrSF with their raw names (backend uses populate_by_name).
function buildPayload(form) {
  const raw = {
    OverallQual:  form.OverallQual,
    GrLivArea:    form.GrLivArea,
    LotArea:      form.LotArea,
    BedroomAbvGr: form.BedroomAbvGr,
    FullBath:     form.FullBath,
    HalfBath:     form.HalfBath,
    TotRmsAbvGrd: form.TotRmsAbvGrd,
    YearBuilt:    form.YearBuilt,
    YearRemodAdd: form.YearRemodAdd,
    GarageCars:   form.GarageCars,
    GarageArea:   form.GarageArea,
    TotalBsmtSF:  form.TotalBsmtSF,
    '1stFlrSF':   form['1stFlrSF'],
    '2ndFlrSF':   form['2ndFlrSF'],
    OpenPorchSF:  form.OpenPorchSF,
    Neighborhood: form.Neighborhood,
    HouseStyle:   form.HouseStyle,
    BldgType:     form.BldgType,
    KitchenQual:  form.KitchenQual,
    ExterQual:    form.ExterQual,
    CentralAir:   form.CentralAir,
    Foundation:   form.Foundation,
    MSSubClass:   form.MSSubClass,
  }
  // Strip null/undefined — backend fills missing with training defaults
  return Object.fromEntries(
    Object.entries(raw).filter(([, v]) => v !== null && v !== undefined && v !== '')
  )
}

// ══════════════════════════════════════════════════════════════════════════
export default function Predict() {
  const { data: schema } = useApi(getSchema)
  const { history, addPrediction } = usePredictionHistory()

  const [form,       setForm]       = useState(DEFAULTS)
  const [result,     setResult]     = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const [showWhatIf, setShowWhatIf] = useState(false)
  const [submitted,  setSubmitted]  = useState(false) // show validation hints after first attempt

  // Once schema loads, apply server-side defaults for dropdowns
  useEffect(() => {
    if (!schema) return
    setForm(prev => {
      const updated = { ...prev }
      Object.entries(schema).forEach(([key, field]) => {
        if (field.type === 'cat' && !prev[key] && field.mode) {
          updated[key] = field.mode
        }
      })
      return updated
    })
  }, [schema])

  const updateField = useCallback((key, val) => {
    setForm(f => ({ ...f, [key]: val }))
  }, [])

  const getSchemaField = (col) => schema?.[col] || {}

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)

    // Client-side validation first
    const validationErrors = validateForm(form)
    if (validationErrors.length > 0) {
      setError(validationErrors.join('\n'))
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const payload = buildPayload(form)
      const res = await predict(payload)
      setResult(res)
      addPrediction({ ...form, predicted_price: res.predicted_price })
      setShowWhatIf(false)
      // Scroll result into view on mobile
      setTimeout(() => {
        document.getElementById('result-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 100)
    } catch (err) {
      setError(err.friendlyMessage || err.message || 'Prediction failed. Please check your inputs and try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setResult(null)
    setShowWhatIf(false)
    setError(null)
    setSubmitted(false)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="section-heading mb-2">Estimate Your Property Value</h1>
        <p className="text-muted">
          Fill in your property details below. Fields marked <span className="text-error">*</span> are required.
          All others fall back to Ames, Iowa training averages.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-8">

        {/* ── FORM (left, 3/5) ── */}
        <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-0" noValidate>

          {/* Section A — Core property info */}
          <FormSection title="A. Property Information">
            <FieldNumber id="OverallQual" label="Overall Quality (1–10)" required
              min={1} max={10} value={form.OverallQual}
              onChange={v => updateField('OverallQual', v)}
              hint="1 = Very Poor · 10 = Very Excellent" />

            <FieldNumber id="GrLivArea" label="Above-Grade Living Area (sq ft)" required
              min={300} max={8000} value={form.GrLivArea}
              onChange={v => updateField('GrLivArea', v)} />

            <FieldNumber id="LotArea" label="Lot Size (sq ft)" required
              min={1300} max={215000} value={form.LotArea}
              onChange={v => updateField('LotArea', v)} />

            <FieldNumber id="BedroomAbvGr" label="Bedrooms Above Grade"
              min={0} max={10} value={form.BedroomAbvGr}
              onChange={v => updateField('BedroomAbvGr', v)} />

            <FieldNumber id="FullBath" label="Full Bathrooms"
              min={0} max={5} value={form.FullBath}
              onChange={v => updateField('FullBath', v)} />

            <FieldNumber id="HalfBath" label="Half Bathrooms"
              min={0} max={3} value={form.HalfBath}
              onChange={v => updateField('HalfBath', v)} />

            <FieldNumber id="TotRmsAbvGrd" label="Total Rooms Above Grade"
              min={2} max={15} value={form.TotRmsAbvGrd}
              onChange={v => updateField('TotRmsAbvGrd', v)}
              hint="Excludes bathrooms" />

            <FieldNumber id="YearBuilt" label="Year Built"
              min={1872} max={2010} value={form.YearBuilt}
              onChange={v => updateField('YearBuilt', v)} />

            <FieldNumber id="YearRemodAdd" label="Year Remodeled"
              min={1950} max={2010} value={form.YearRemodAdd}
              onChange={v => updateField('YearRemodAdd', v)}
              hint="Same as Year Built if no remodeling" />
          </FormSection>

          {/* Section B — Features */}
          <FormSection title="B. Property Features">
            <FieldNumber id="GarageCars" label="Garage Capacity (cars)" isFloat
              min={0} max={4} value={form.GarageCars}
              onChange={v => updateField('GarageCars', v)} />

            <FieldNumber id="GarageArea" label="Garage Area (sq ft)" isFloat
              min={0} max={1500} value={form.GarageArea}
              onChange={v => updateField('GarageArea', v)} />

            <FieldNumber id="TotalBsmtSF" label="Basement Area (sq ft)" isFloat
              min={0} max={7000} value={form.TotalBsmtSF}
              onChange={v => updateField('TotalBsmtSF', v)}
              hint="0 if no basement" />

            <FieldNumber id="1stFlrSF" label="1st Floor Area (sq ft)"
              min={0} max={5000} value={form['1stFlrSF']}
              onChange={v => updateField('1stFlrSF', v)} />

            <FieldNumber id="2ndFlrSF" label="2nd Floor Area (sq ft)"
              min={0} max={3000} value={form['2ndFlrSF']}
              onChange={v => updateField('2ndFlrSF', v)}
              hint="0 if single story" />

            <FieldNumber id="OpenPorchSF" label="Open Porch Area (sq ft)"
              min={0} max={600} value={form.OpenPorchSF}
              onChange={v => updateField('OpenPorchSF', v)} />

            <FieldSelect id="KitchenQual" label="Kitchen Quality"
              categories={getSchemaField('KitchenQual').categories || ['Ex','Gd','TA','Fa','Po']}
              value={form.KitchenQual} onChange={v => updateField('KitchenQual', v)} />

            <FieldSelect id="ExterQual" label="Exterior Quality"
              categories={getSchemaField('ExterQual').categories || ['Ex','Gd','TA','Fa','Po']}
              value={form.ExterQual} onChange={v => updateField('ExterQual', v)} />
          </FormSection>

          {/* Section C — Location & extras */}
          <FormSection title="C. Location & Additional Details" defaultOpen={false}>
            <FieldSelect id="Neighborhood" label="Neighborhood"
              categories={getSchemaField('Neighborhood').categories || ['NAmes','CollgCr','OldTown','Edwards','Somerst']}
              value={form.Neighborhood} onChange={v => updateField('Neighborhood', v)} />

            <FieldSelect id="HouseStyle" label="House Style"
              categories={getSchemaField('HouseStyle').categories || ['1Story','2Story','1.5Fin','SFoyer','SLvl']}
              value={form.HouseStyle} onChange={v => updateField('HouseStyle', v)} />

            <FieldSelect id="BldgType" label="Building Type"
              categories={getSchemaField('BldgType').categories || ['1Fam','TwnhsE','Duplex','Twnhs','2fmCon']}
              value={form.BldgType} onChange={v => updateField('BldgType', v)} />

            <FieldSelect id="CentralAir" label="Central Air Conditioning"
              categories={getSchemaField('CentralAir').categories || ['Y','N']}
              value={form.CentralAir} onChange={v => updateField('CentralAir', v)} />

            <FieldSelect id="Foundation" label="Foundation Type"
              categories={getSchemaField('Foundation').categories || ['PConc','CBlock','BrkTil','Wood','Slab','Stone']}
              value={form.Foundation} onChange={v => updateField('Foundation', v)} />

            <FieldNumber id="MSSubClass" label="Dwelling Type Code"
              min={20} max={190} value={form.MSSubClass}
              onChange={v => updateField('MSSubClass', v)}
              hint="20=1-Story 1946+, 60=2-Story 1946+, 50=1.5-Story" />
          </FormSection>

          {/* Error display */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-error/8 border border-error/20 text-error text-sm mb-4">
              <AlertCircle size={18} className="mt-0.5 shrink-0"/>
              <div>
                {error.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-4 text-base flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <><Loader size={18} className="animate-spin"/> Calculating — please wait…</>
            ) : (
              <>Calculate Property Value</>
            )}
          </button>

          {/* Wake-up notice */}
          {loading && (
            <p className="text-xs text-muted text-center mt-2">
              The backend may need up to 30 seconds to wake up (Render free tier).
            </p>
          )}
        </form>

        {/* ── RIGHT PANEL (2/5) ── */}
        <div className="lg:col-span-2 space-y-6" id="result-panel">
          <div className="lg:sticky lg:top-20 space-y-6">

            {/* Live blueprint */}
            <HouseBlueprint formData={form} />

            {/* Success banner */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  {/* Quick success badge */}
                  <div className="flex items-center gap-2 text-success text-sm font-medium mb-3">
                    <CheckCircle2 size={16}/>
                    Prediction successful
                  </div>

                  <ValuationCertificate
                    result={result}
                    formData={form}
                    onClose={handleReset}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* What-If panel */}
            {result && (
              <div>
                <button
                  onClick={() => setShowWhatIf(!showWhatIf)}
                  className="w-full btn-outline text-sm py-2 mb-3"
                >
                  {showWhatIf ? 'Hide' : 'Open'} Renovation Simulator
                </button>
                {showWhatIf && (
                  <WhatIfPanel baseFormData={buildPayload(form)} basePrice={result.predicted_price} />
                )}
              </div>
            )}

            {/* Session history */}
            {history.length > 1 && (
              <div className="card p-4">
                <h3 className="font-serif text-sm font-semibold text-espresso mb-3">
                  Session History
                </h3>
                <div className="space-y-2">
                  {history.slice(0, 5).map(h => (
                    <div key={h.id} className="flex justify-between text-xs">
                      <span className="text-muted">{h.Neighborhood} · {h.GrLivArea?.toLocaleString()} sqft · Q{h.OverallQual}</span>
                      <span className="font-mono text-primary font-medium">
                        ${h.predicted_price?.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}
