/**
 * About Page — Project documentation and ML workflow
 */

import { motion } from 'framer-motion'
import { Database, GitBranch, Cpu, BarChart2, FileText, Globe } from 'lucide-react'

const algorithms = [
  {
    name: 'Linear Regression',
    icon: '📏',
    desc: 'The simplest model — fits a straight line through the data. Fast and interpretable, but cannot capture non-linear patterns. Good baseline.',
    strength: 'Interpretable, fast',
    weakness: 'Cannot capture complex relationships',
  },
  {
    name: 'Ridge Regression',
    icon: '🔧',
    desc: 'Linear Regression with L2 regularization. The alpha parameter penalizes large coefficients, reducing overfitting when many correlated features are present.',
    strength: 'Handles correlated features, less overfitting',
    weakness: 'Still linear; needs good features',
  },
  {
    name: 'Decision Tree',
    icon: '🌳',
    desc: 'Splits data into rectangular regions using a tree of if/else rules. Very interpretable, can capture non-linearity, but prone to overfitting without pruning.',
    strength: 'Non-linear, easy to visualise',
    weakness: 'Overfits without depth limits',
  },
  {
    name: 'Random Forest',
    icon: '🌲',
    desc: 'An ensemble of many Decision Trees. Each tree trains on a random data subset (bagging) and random feature subset. Averaging reduces variance and overfitting.',
    strength: 'Robust, non-linear, feature importance',
    weakness: 'Less interpretable, slower to train',
  },
]

const techStack = [
  { icon: '🐍', name: 'Python 3.10+',  desc: 'Core ML language' },
  { icon: '📊', name: 'scikit-learn',   desc: 'ML pipeline, models, CV' },
  { icon: '🐼', name: 'Pandas',         desc: 'Data manipulation' },
  { icon: '🔢', name: 'NumPy',          desc: 'Numerical operations' },
  { icon: '📈', name: 'Matplotlib / Seaborn', desc: 'EDA visualisations' },
  { icon: '⚡', name: 'FastAPI',        desc: 'REST API backend' },
  { icon: '⚛️', name: 'React 18',       desc: 'Frontend framework' },
  { icon: '🎨', name: 'Tailwind CSS',   desc: 'Styling' },
  { icon: '📉', name: 'Recharts',       desc: 'Interactive charts' },
  { icon: '🎬', name: 'Framer Motion',  desc: 'Animations' },
]

const workflow = [
  'Data Collection',
  'EDA & Visualization',
  'Preprocessing',
  'Feature Engineering',
  'Model Training',
  'Evaluation & Tuning',
  'Prediction API',
]

const fadeUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }

export default function About() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

      {/* Header */}
      <div className="mb-12 text-center">
        <h1 className="section-heading mb-3">About the Project</h1>
        <p className="text-muted max-w-2xl mx-auto leading-relaxed">
          HOMESCAPE AI is a complete, interview-ready ML project demonstrating the full pipeline
          from raw data to a production-style web application.
        </p>
      </div>

      {/* Dataset */}
      <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }}
        variants={fadeUp} className="card p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Database size={20} className="text-primary"/>
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold text-espresso mb-2">The Dataset</h2>
            <p className="text-sm text-muted leading-relaxed mb-3">
              <strong className="text-htext">Kaggle — House Prices: Advanced Regression Techniques</strong>
              {' '}(Ames, Iowa Housing Dataset by Dean De Cock)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              {[
                { label: 'Training rows',  value: '1,460' },
                { label: 'Test rows',      value: '1,459' },
                { label: 'Raw features',   value: '79' },
                { label: 'Target',         value: 'SalePrice ($)' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-bg rounded-xl p-3">
                  <div className="font-mono text-lg font-semibold text-espresso">{value}</div>
                  <div className="text-xs text-muted">{label}</div>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted mt-3 italic">
              ⚠️ Prices reflect Ames, Iowa market conditions 2006–2010. Not current market valuations.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Workflow */}
      <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }}
        variants={fadeUp} className="card p-6 mb-6">
        <h2 className="font-serif text-xl font-semibold text-espresso mb-4">ML Workflow</h2>
        <div className="flex flex-wrap items-center gap-2">
          {workflow.map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/15">
                <span className="font-mono text-xs text-gold">{String(i+1).padStart(2,'0')}</span>
                <span className="text-xs font-medium text-primary">{step}</span>
              </div>
              {i < workflow.length - 1 && <span className="text-primary/30">→</span>}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Algorithms */}
      <div className="mb-6">
        <h2 className="font-serif text-2xl font-semibold text-espresso mb-4">The Four Algorithms</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {algorithms.map(({ name, icon, desc, strength, weakness }) => (
            <motion.div key={name} initial="hidden" whileInView="visible"
              viewport={{ once: true }} variants={fadeUp}
              className="card p-5">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">{icon}</span>
                <h3 className="font-serif text-lg font-semibold text-espresso">{name}</h3>
              </div>
              <p className="text-sm text-muted leading-relaxed mb-3">{desc}</p>
              <div className="text-xs space-y-1">
                <div className="flex gap-2">
                  <span className="text-success font-medium w-20 shrink-0">✓ Strength:</span>
                  <span className="text-muted">{strength}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-error font-medium w-20 shrink-0">✗ Weakness:</span>
                  <span className="text-muted">{weakness}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Tech Stack */}
      <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }}
        variants={fadeUp} className="card p-6 mb-6">
        <h2 className="font-serif text-xl font-semibold text-espresso mb-4">Tech Stack</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {techStack.map(({ icon, name, desc }) => (
            <div key={name} className="text-center p-3 bg-bg rounded-xl">
              <div className="text-2xl mb-1">{icon}</div>
              <div className="text-xs font-medium text-htext">{name}</div>
              <div className="text-xs text-muted mt-0.5">{desc}</div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Limitations */}
      <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }}
        variants={fadeUp} className="card p-6 mb-6 border-gold/30">
        <h2 className="font-serif text-xl font-semibold text-espresso mb-3">Limitations</h2>
        <ul className="text-sm text-muted space-y-2">
          {[
            'Dataset covers only Ames, Iowa (2006–2010). Predictions do not reflect current prices.',
            'Missing neighborhood-level time trends (interest rates, economic conditions).',
            'The model does not know about renovations made after YrSold.',
            'Extreme luxury properties or truly unique homes may be undervalued.',
            'No geospatial features (proximity to amenities, schools, transit).',
          ].map((l, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-gold shrink-0">—</span>
              {l}
            </li>
          ))}
        </ul>
      </motion.div>

      {/* Future work */}
      <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }}
        variants={fadeUp} className="card p-6">
        <h2 className="font-serif text-xl font-semibold text-espresso mb-3">Future Improvements</h2>
        <ul className="text-sm text-muted space-y-2">
          {[
            'XGBoost / LightGBM for potentially lower RMSE.',
            'SHAP values for per-prediction explainability.',
            'Stacking ensemble (blend multiple models).',
            'Time-series adjustment for year-over-year appreciation.',
            'Real current MLS data via API integration.',
            'User accounts with saved prediction history (database).',
          ].map((l, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-primary shrink-0">+</span>
              {l}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  )
}
