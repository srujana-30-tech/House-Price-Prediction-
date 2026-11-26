/**
 * Model Insights Page — "The Drafting Table"
 * Shows all real metrics and charts from outputs/*.json via the API.
 */

import { motion } from 'framer-motion'
import { TrendingUp, Award, BarChart2, AlertCircle } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import {
  getMetrics, getFeatureImportance, getCVResults,
  getResiduals, getActualVsPredicted
} from '../lib/api'
import {
  ActualVsPredictedChart, FeatureImportanceChart,
  ModelComparisonChart, ResidualChart, CVResultsChart
} from '../components/Charts'

function StatCard({ label, value, unit, icon: Icon, highlight }) {
  return (
    <div className={`card p-5 ${highlight ? 'border-gold' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs text-muted uppercase tracking-widest">{label}</span>
        {Icon && <Icon size={16} className={highlight ? 'text-gold' : 'text-muted'}/>}
      </div>
      <div className="font-mono text-2xl font-semibold text-espresso">{value}</div>
      {unit && <div className="text-xs text-muted mt-0.5">{unit}</div>}
    </div>
  )
}

function ChartCard({ title, explanation, children, loading, error }) {
  return (
    <div className="card p-6">
      <h3 className="font-serif text-lg font-semibold text-espresso mb-1">{title}</h3>
      {loading && <div className="h-48 flex items-center justify-center text-muted text-sm">Loading...</div>}
      {error && (
        <div className="flex items-center gap-2 text-error text-sm p-3 bg-error/8 rounded-xl">
          <AlertCircle size={14}/> {error}
        </div>
      )}
      {!loading && !error && children}
      {explanation && (
        <p className="text-xs text-muted mt-4 leading-relaxed border-t border-border pt-3">
          💡 {explanation}
        </p>
      )}
    </div>
  )
}

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }

export default function Insights() {
  const { data: metrics,    loading: mLoad,  error: mErr  } = useApi(getMetrics)
  const { data: fi,         loading: fiLoad, error: fiErr } = useApi(getFeatureImportance)
  const { data: cv,         loading: cvLoad, error: cvErr } = useApi(getCVResults)
  const { data: residuals,  loading: rLoad,  error: rErr  } = useApi(getResiduals)
  const { data: avp,        loading: avpLoad,error: avpErr} = useApi(getActualVsPredicted)

  const best     = metrics?.models?.find(m => m.model === metrics?.best_model) || null
  const allModels = metrics?.models || []

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

      {/* Header */}
      <div className="mb-10">
        <h1 className="section-heading mb-2">Model Performance & Insights</h1>
        <p className="text-muted">
          Every number on this page comes directly from <span className="font-mono text-xs bg-bg px-1.5 py-0.5 rounded">outputs/metrics.json</span> via the API. No hardcoded values.
        </p>
      </div>

      {/* ── STAT CARDS ── */}
      {mLoad && <div className="text-muted text-sm mb-6">Loading metrics...</div>}
      {mErr  && (
        <div className="flex items-center gap-2 text-error text-sm mb-6 p-4 card">
          <AlertCircle size={15}/> {mErr} — Make sure the backend is running and train.py has been executed.
        </div>
      )}
      {best && (
        <motion.div
          initial="hidden" animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10"
        >
          <motion.div variants={fadeUp}>
            <StatCard label="Best Model" value={metrics?.best_model} icon={Award} highlight />
          </motion.div>
          <motion.div variants={fadeUp}>
            <StatCard label="MAE" value={`$${best.MAE?.toLocaleString(undefined, {maximumFractionDigits: 0})}`} unit="Mean Absolute Error" icon={TrendingUp} />
          </motion.div>
          <motion.div variants={fadeUp}>
            <StatCard label="RMSE" value={`$${best.RMSE?.toLocaleString(undefined, {maximumFractionDigits: 0})}`} unit="Root Mean Squared Error" icon={BarChart2} />
          </motion.div>
          <motion.div variants={fadeUp}>
            <StatCard label="R² Score" value={best.R2?.toFixed(4)} unit="Explained variance (1.0 = perfect)" />
          </motion.div>
        </motion.div>
      )}

      {/* ── CHARTS GRID ── */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <ChartCard
          title="Actual vs Predicted"
          explanation="Each dot is a house from the validation set. The gold dashed line is a perfect prediction. Points close to the line = accurate model. Clusters far from the line reveal where the model struggles."
          loading={avpLoad} error={avpErr}
        >
          <ActualVsPredictedChart data={avp} />
        </ChartCard>

        <ChartCard
          title="Top Feature Importances"
          explanation="Computed from the Random Forest's Gini impurity decrease. Longer bars = more influence on predictions. OverallQual and GrLivArea dominate most Ames models."
          loading={fiLoad} error={fiErr}
        >
          <FeatureImportanceChart data={fi} />
        </ChartCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <ChartCard
          title="Model Comparison"
          explanation="RMSE (top) and R² (bottom) for all 4 models on the same held-out 20% validation set. Gold bar = best model. Lower RMSE and higher R² are better."
          loading={mLoad} error={mErr}
        >
          <ModelComparisonChart data={allModels} bestModel={metrics?.best_model} />
        </ChartCard>

        <ChartCard
          title="Residual Distribution"
          explanation="Residual = Actual − Predicted. A good model has residuals centered at 0 (gold line), roughly bell-shaped. Skew or long tails indicate systematic under/over-prediction."
          loading={rLoad} error={rErr}
        >
          <ResidualChart data={residuals} />
        </ChartCard>
      </div>

      <div className="mb-6">
        <ChartCard
          title="5-Fold Cross-Validation RMSE"
          explanation="CV tests the model on 5 different held-out folds. Lower mean = better accuracy; lower std = more consistent. A large std means the model is sensitive to which data it trains on (high variance)."
          loading={cvLoad} error={cvErr}
        >
          <CVResultsChart data={cv} />
        </ChartCard>
      </div>

      {/* ── MODEL COMPARISON TABLE ── */}
      {allModels.length > 0 && (
        <div className="card p-6">
          <h3 className="font-serif text-lg font-semibold text-espresso mb-4">
            Detailed Comparison Table
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted text-xs uppercase tracking-wider">
                  <th className="text-left pb-3 pr-6">Model</th>
                  <th className="text-right pb-3 pr-6">MAE</th>
                  <th className="text-right pb-3 pr-6">MSE</th>
                  <th className="text-right pb-3 pr-6">RMSE</th>
                  <th className="text-right pb-3">R²</th>
                </tr>
              </thead>
              <tbody>
                {allModels.map(m => (
                  <tr key={m.model}
                    className={`border-b border-border/50 ${m.model === metrics?.best_model ? 'bg-gold/5' : ''}`}>
                    <td className={`py-3 pr-6 font-medium ${m.model === metrics?.best_model ? 'text-primary' : 'text-htext'}`}>
                      {m.model === metrics?.best_model ? '🏆 ' : ''}{m.model}
                    </td>
                    <td className="py-3 pr-6 text-right font-mono text-xs">
                      ${m.MAE?.toLocaleString(undefined, {maximumFractionDigits: 0})}
                    </td>
                    <td className="py-3 pr-6 text-right font-mono text-xs text-muted">
                      ${m.MSE?.toLocaleString(undefined, {maximumFractionDigits: 0})}
                    </td>
                    <td className="py-3 pr-6 text-right font-mono text-xs">
                      ${m.RMSE?.toLocaleString(undefined, {maximumFractionDigits: 0})}
                    </td>
                    <td className={`py-3 text-right font-mono text-xs ${m.R2 > 0.85 ? 'text-success' : m.R2 > 0.7 ? 'text-primary' : 'text-muted'}`}>
                      {m.R2?.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted mt-4">
            All metrics evaluated on the held-out 20% validation set.
            Prices are in original USD scale (log transform reversed).
          </p>
        </div>
      )}
    </div>
  )
}
