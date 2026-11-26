/**
 * Charts for the Insights page
 * All use Recharts with the HOMESCAPE AI warm color palette.
 * Data comes from API endpoints, never hardcoded.
 */

import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
  BarChart, Bar, Cell, ResponsiveContainer, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ErrorBar,
  LineChart, Line, Area, AreaChart,
} from 'recharts'

const COLORS = {
  primary:  '#795548',
  gold:     '#C49A6C',
  success:  '#52796F',
  error:    '#B45353',
  muted:    '#78716C',
  espresso: '#3E2723',
  bg:       '#F5F0E8',
  card:     '#FFFCF7',
  border:   '#E7DED1',
}

const MODEL_COLORS = ['#795548', '#C49A6C', '#52796F', '#B45353']

const fmt = (v) => `$${(v/1000).toFixed(0)}K`
const fmtFull = (v) => `$${Number(v).toLocaleString()}`

// ── Tooltip style ─────────────────────────────────────────────────────────
const TooltipStyle = {
  contentStyle: {
    background: COLORS.card,
    border: `1px solid ${COLORS.border}`,
    borderRadius: '12px',
    fontSize: '12px',
    fontFamily: 'Inter, sans-serif',
    color: COLORS.espresso,
  },
  labelStyle: { color: COLORS.muted, fontWeight: 500 },
}

// ── Actual vs Predicted Scatter ───────────────────────────────────────────
export function ActualVsPredictedChart({ data }) {
  if (!data?.length) return <ChartPlaceholder label="Actual vs Predicted" />

  const all = data.flatMap(d => [d.actual, d.predicted])
  const mn  = Math.min(...all) * 0.9
  const mx  = Math.max(...all) * 1.05

  return (
    <ResponsiveContainer width="100%" height={320}>
      <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border}/>
        <XAxis dataKey="actual"    type="number" domain={[mn, mx]} tickFormatter={fmt}
               name="Actual" label={{ value: 'Actual ($)', position: 'insideBottom', offset: -10, fill: COLORS.muted, fontSize: 12 }}/>
        <YAxis dataKey="predicted" type="number" domain={[mn, mx]} tickFormatter={fmt}
               name="Predicted" label={{ value: 'Predicted ($)', angle: -90, position: 'insideLeft', offset: 10, fill: COLORS.muted, fontSize: 12 }}/>
        <Tooltip {...TooltipStyle}
          formatter={(v) => [fmtFull(v)]}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const d = payload[0]?.payload
            return (
              <div style={TooltipStyle.contentStyle}>
                <p style={{ color: COLORS.muted }}>Actual: <strong>{fmtFull(d?.actual)}</strong></p>
                <p style={{ color: COLORS.muted }}>Predicted: <strong>{fmtFull(d?.predicted)}</strong></p>
                <p style={{ color: d?.actual > d?.predicted ? COLORS.error : COLORS.success, fontSize: 11 }}>
                  Δ {fmtFull(Math.abs((d?.actual || 0) - (d?.predicted || 0)))}
                </p>
              </div>
            )
          }}
        />
        {/* Perfect prediction line */}
        <ReferenceLine segment={[{ x: mn, y: mn }, { x: mx, y: mx }]}
                       stroke={COLORS.gold} strokeDasharray="5 3" strokeWidth={1.5}
                       label={{ value: 'Perfect', fill: COLORS.gold, fontSize: 10 }}/>
        <Scatter data={data} fill={COLORS.primary} fillOpacity={0.5} r={3}/>
      </ScatterChart>
    </ResponsiveContainer>
  )
}

// ── Feature Importance ────────────────────────────────────────────────────
export function FeatureImportanceChart({ data }) {
  if (!data?.length) return <ChartPlaceholder label="Feature Importance" />

  const top15 = [...data].sort((a, b) => b.importance - a.importance).slice(0, 15)
  const colorScale = top15.map((_, i) =>
    `hsl(${25 + i * 4}, ${60 - i * 2}%, ${35 + i * 2}%)`
  )

  return (
    <ResponsiveContainer width="100%" height={380}>
      <BarChart
        data={top15}
        layout="vertical"
        margin={{ top: 5, right: 30, bottom: 5, left: 140 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} horizontal={false}/>
        <XAxis type="number" tickFormatter={v => v.toFixed(3)}
               tick={{ fontSize: 11, fill: COLORS.muted }}/>
        <YAxis dataKey="feature" type="category" width={130}
               tick={{ fontSize: 10, fill: COLORS.muted }}/>
        <Tooltip {...TooltipStyle}
          formatter={(v) => [v.toFixed(4), 'Importance']}/>
        <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
          {top15.map((_, i) => <Cell key={i} fill={colorScale[i]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Model Comparison ──────────────────────────────────────────────────────
export function ModelComparisonChart({ data, bestModel }) {
  if (!data?.length) return <ChartPlaceholder label="Model Comparison" />

  return (
    <div className="space-y-4">
      {/* RMSE comparison */}
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 10, right: 20, bottom: 40, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border}/>
          <XAxis dataKey="model" tick={{ fontSize: 11, fill: COLORS.muted }} angle={-15} textAnchor="end"/>
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: COLORS.muted }}/>
          <Tooltip {...TooltipStyle} formatter={(v) => [fmtFull(v), 'RMSE']}/>
          <Bar dataKey="RMSE" radius={[4, 4, 0, 0]} name="RMSE">
            {data.map((entry, i) => (
              <Cell key={i}
                fill={entry.model === bestModel ? COLORS.gold : COLORS.primary}
                fillOpacity={entry.model === bestModel ? 1 : 0.65}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* R² comparison */}
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 5, right: 20, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border}/>
          <XAxis dataKey="model" tick={{ fontSize: 10, fill: COLORS.muted }}/>
          <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: COLORS.muted }}
                 tickFormatter={v => v.toFixed(2)}/>
          <Tooltip {...TooltipStyle} formatter={(v) => [v.toFixed(4), 'R²']}/>
          <Bar dataKey="R2" radius={[4, 4, 0, 0]} name="R²">
            {data.map((entry, i) => (
              <Cell key={i}
                fill={entry.model === bestModel ? COLORS.success : COLORS.muted}
                fillOpacity={entry.model === bestModel ? 0.9 : 0.5}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// ── Residual Distribution ─────────────────────────────────────────────────
export function ResidualChart({ data }) {
  if (!data?.residuals?.length) return <ChartPlaceholder label="Residuals" />

  // Build histogram bins
  const residuals = data.residuals
  const mn = Math.min(...residuals)
  const mx = Math.max(...residuals)
  const bins = 30
  const binW = (mx - mn) / bins
  const hist = Array.from({ length: bins }, (_, i) => ({
    bin: Math.round(mn + i * binW + binW / 2),
    count: residuals.filter(r => r >= mn + i * binW && r < mn + (i + 1) * binW).length,
  }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={hist} margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border}/>
        <XAxis dataKey="bin" tickFormatter={fmt}
               tick={{ fontSize: 10, fill: COLORS.muted }}
               label={{ value: 'Residual ($)', position: 'insideBottom', offset: -10, fill: COLORS.muted, fontSize: 12 }}/>
        <YAxis tick={{ fontSize: 10, fill: COLORS.muted }}
               label={{ value: 'Count', angle: -90, position: 'insideLeft', fill: COLORS.muted, fontSize: 12 }}/>
        <ReferenceLine x={0} stroke={COLORS.gold} strokeWidth={1.5} strokeDasharray="4 2"/>
        <Tooltip {...TooltipStyle} formatter={(v, n) => [v, 'Count']} labelFormatter={v => `~${fmtFull(v)}`}/>
        <Bar dataKey="count" fill={COLORS.primary} fillOpacity={0.7} radius={[2, 2, 0, 0]}/>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── CV Results ────────────────────────────────────────────────────────────
export function CVResultsChart({ data }) {
  if (!data?.length) return <ChartPlaceholder label="CV Results" />

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 10, right: 30, bottom: 20, left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border}/>
        <XAxis dataKey="model" tick={{ fontSize: 11, fill: COLORS.muted }}/>
        <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: COLORS.muted }}/>
        <Tooltip {...TooltipStyle}
          formatter={(v) => [fmtFull(v)]}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const d = payload[0]?.payload
            return (
              <div style={TooltipStyle.contentStyle}>
                <p style={{ fontWeight: 600, color: COLORS.espresso }}>{d.model}</p>
                <p style={{ color: COLORS.muted }}>Mean RMSE: <strong>{fmtFull(d.RMSE_mean)}</strong></p>
                <p style={{ color: COLORS.muted }}>Std: ±{fmtFull(d.RMSE_std)}</p>
              </div>
            )
          }}
        />
        <Bar dataKey="RMSE_mean" radius={[4, 4, 0, 0]}>
          {data.map((_, i) => <Cell key={i} fill={MODEL_COLORS[i % MODEL_COLORS.length]}/>)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Placeholder ───────────────────────────────────────────────────────────
function ChartPlaceholder({ label }) {
  return (
    <div className="h-48 flex items-center justify-center rounded-xl bg-bg border border-border">
      <span className="text-muted text-sm">{label} — no data yet</span>
    </div>
  )
}
