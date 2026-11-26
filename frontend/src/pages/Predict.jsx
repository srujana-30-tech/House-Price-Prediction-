/**
 * Predict Page — Property Valuation Form
 * Two-column layout: form (left) + live blueprint + result (right)
 */

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'

import { predict, getSchema } from '../lib/api'
import { useApi } from '../hooks/useApi'
import { usePredictionHistory } from '../hooks/usePredictionHistory'

import HouseBlueprint from '../components/HouseBlueprint'
import ValuationCertificate from '../components/ValuationCertificate'
import WhatIfPanel from '../components/WhatIfPanel'

// Quality label maps
const QUAL_LABELS = { Ex: 'Excellent', Gd: 'Good', TA: 'Average', Fa: 'Fair', Po: 'Poor' }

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

function FieldInput({ id, label, type, min, max, step = 1, value, onChange, hint }) {
  return (
    <div>
      <label htmlFor={id} className="form-label">{label}</label>
      <input
        id={id} type={type === 'float' ? 'number' : type === 'int' ? 'number' : 'text'}
        min={min} max={max} step={type === 'float' ? '0.5' : step}
        value={value}
        onChange={e => onChange(type === 'int' || type === 'float' ? Number(e.target.value) : e.target.value)}
        className="form-input"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && <p id={`${id}-hint`} className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  )
}

function FieldSelect({ id, label, categories, value, onChange, hint }) {
  return (
    <div>
      <label htmlFor={id} className="form-label">{label}</label>
      <select
        id={id} value={value}
        onChange={e => onChange(e.target.value)}
        className="form-input"
        aria-describedby={hint ? `${id}-hint` : undefined}
      >
        {(categories || []).map(c => (
          <option key={c} value={c}>{QUAL_LABELS[c] || c}</option>
        ))}
      </select>
      {hint && <p id={`${id}-hint`} className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  )
}

// Default form values (medians/modes — will be overridden by /api/schema)
const DEFAULTS = {
  OverallQual: 6, GrLivArea: 1500, LotArea: 9478, BedroomAbvGr: 3,
  FullBath: 2, HalfBath: 0, TotRmsAbvGrd: 7,
  YearBuilt: 2000, YearRemodAdd: 2000,
  GarageCars: 2, GarageArea: 480, TotalBsmtSF: 991,
  '1stFlrSF': 1000, '2ndFlrSF': 0, OpenPorchSF: 46,
  Neighborhood: 'NAmes', HouseStyle: '1Story', BldgType: '1Fam',
  KitchenQual: 'TA', ExterQual: 'TA', CentralAir: 'Y',
  Foundation: 'CBlock', MSSubClass: 20,
}

export default function Predict() {
  const { data: schema } = useApi(getSchema)
  const { history, addPrediction } = usePredictionHistory()

  const [form,    setForm]    = useState(DEFAULTS)
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)
  const [showWhatIf, setShowWhatIf] = useState(false)

  // Update schema defaults once loaded
  // useEffect(() => {
  //   if (schema) { /* can apply schema defaults here */ }
  // }, [schema])

  const updateField = useCallback((key, val) => {
    setForm(f => ({ ...f, [key]: val }))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)

    // Validation
    if (form.YearRemodAdd < form.YearBuilt) {
      setError('Year Remodeled cannot be before Year Built.')
      setLoading(false)
      return
    }

    try {
      const payload = { ...form, '1stFlrSF': form['1stFlrSF'], '2ndFlrSF': form['2ndFlrSF'] }
      const res = await predict(payload)
      setResult(res)
      addPrediction({ ...form, predicted_price: res.predicted_price })
      setShowWhatIf(false)
    } catch (err) {
      const msg = err.response?.data?.detail
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg) || 'Prediction failed. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  const getSchemaField = (col) => schema?.[col] || {}

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="section-heading mb-2">Estimate Your Property Value</h1>
        <p className="text-muted">
          Fill in your property details. The model fills any missing fields with training averages.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-8">

        {/* ── FORM (left, 3/5) ── */}
        <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-0">

          {/* Section A */}
          <FormSection title="A. Property Information">
            <FieldInput id="OverallQual" label="Overall Quality (1–10)" type="int"
              min={1} max={10} value={form.OverallQual}
              onChange={v => updateField('OverallQual', v)}
              hint="1 = Very Poor · 10 = Very Excellent" />
            <FieldInput id="GrLivArea" label="Living Area (sq ft)" type="int"
              min={300} max={8000} value={form.GrLivArea}
              onChange={v => updateField('GrLivArea', v)} />
            <FieldInput id="LotArea" label="Lot Area (sq ft)" type="int"
              min={1300} max={215000} value={form.LotArea}
              onChange={v => updateField('LotArea', v)} />
            <FieldInput id="BedroomAbvGr" label="Bedrooms Above Grade" type="int"
              min={0} max={8} value={form.BedroomAbvGr}
              onChange={v => updateField('BedroomAbvGr', v)} />
            <FieldInput id="FullBath" label="Full Bathrooms" type="int"
              min={0} max={4} value={form.FullBath}
              onChange={v => updateField('FullBath', v)} />
            <FieldInput id="HalfBath" label="Half Bathrooms" type="int"
              min={0} max={3} value={form.HalfBath}
              onChange={v => updateField('HalfBath', v)} />
            <FieldInput id="YearBuilt" label="Year Built" type="int"
              min={1872} max={2010} value={form.YearBuilt}
              onChange={v => updateField('YearBuilt', v)} />
            <FieldInput id="YearRemodAdd" label="Year Remodeled" type="int"
              min={1950} max={2010} value={form.YearRemodAdd}
              onChange={v => updateField('YearRemodAdd', v)}
              hint="Same as Year Built if no remodeling" />
          </FormSection>

          {/* Section B */}
          <FormSection title="B. Property Features">
            <FieldInput id="GarageCars" label="Garage Capacity (cars)" type="float"
              min={0} max={4} step={1} value={form.GarageCars}
              onChange={v => updateField('GarageCars', v)} />
            <FieldInput id="GarageArea" label="Garage Area (sq ft)" type="float"
              min={0} max={1418} value={form.GarageArea}
              onChange={v => updateField('GarageArea', v)} />
            <FieldInput id="TotalBsmtSF" label="Basement Area (sq ft)" type="float"
              min={0} max={6110} value={form.TotalBsmtSF}
              onChange={v => updateField('TotalBsmtSF', v)}
              hint="0 if no basement" />
            <FieldInput id="1stFlrSF" label="1st Floor Area (sq ft)" type="int"
              min={334} max={4692} value={form['1stFlrSF']}
              onChange={v => updateField('1stFlrSF', v)} />
            <FieldInput id="2ndFlrSF" label="2nd Floor Area (sq ft)" type="int"
              min={0} max={2065} value={form['2ndFlrSF']}
              onChange={v => updateField('2ndFlrSF', v)}
              hint="0 if single story" />
            <FieldInput id="OpenPorchSF" label="Open Porch Area (sq ft)" type="int"
              min={0} max={547} value={form.OpenPorchSF}
              onChange={v => updateField('OpenPorchSF', v)} />
            <FieldSelect id="KitchenQual" label="Kitchen Quality"
              categories={getSchemaField('KitchenQual').categories || ['Ex','Gd','TA','Fa','Po']}
              value={form.KitchenQual} onChange={v => updateField('KitchenQual', v)} />
            <FieldSelect id="ExterQual" label="Exterior Quality"
              categories={getSchemaField('ExterQual').categories || ['Ex','Gd','TA','Fa','Po']}
              value={form.ExterQual} onChange={v => updateField('ExterQual', v)} />
          </FormSection>

          {/* Section C */}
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
            <FieldInput id="TotRmsAbvGrd" label="Total Rooms Above Grade" type="int"
              min={2} max={15} value={form.TotRmsAbvGrd}
              onChange={v => updateField('TotRmsAbvGrd', v)} />
          </FormSection>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 p-4 rounded-xl bg-error/8 border border-error/20 text-error text-sm">
              <AlertCircle size={16} className="mt-0.5 shrink-0"/>
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-4 text-base flex items-center justify-center gap-3"
          >
            {loading ? (
              <><Loader size={18} className="animate-spin"/> Calculating...</>
            ) : (
              <>Calculate Property Value</>
            )}
          </button>
        </form>

        {/* ── RIGHT PANEL (2/5) ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Live blueprint — sticky on desktop */}
          <div className="lg:sticky lg:top-20 space-y-6">
            <HouseBlueprint formData={form} />

            {/* Result certificate */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <ValuationCertificate
                    result={result}
                    formData={form}
                    onClose={() => { setResult(null); setShowWhatIf(false) }}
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
                  <WhatIfPanel baseFormData={form} basePrice={result.predicted_price} />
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
                      <span className="text-muted">{h.Neighborhood} · {h.GrLivArea} sqft · Q{h.OverallQual}</span>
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
