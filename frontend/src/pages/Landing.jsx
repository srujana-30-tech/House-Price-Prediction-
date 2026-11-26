/**
 * Landing Page — HOMESCAPE AI
 * Hero + Stats + How It Works + Features + About Snippet + Footer-ready layout
 */

import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BarChart2, Brain, Home, Database, Shield, Zap, TrendingUp } from 'lucide-react'

// Self-contained architectural SVG illustration (no hotlinked images)
function ArchitecturalIllustration() {
  return (
    <svg viewBox="0 0 400 300" className="w-full max-w-md" aria-label="Architectural house illustration">
      {/* Sky background */}
      <rect width="400" height="300" fill="#F5F0E8"/>

      {/* Grid */}
      <defs>
        <pattern id="landing-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(121,85,72,0.07)" strokeWidth="0.5"/>
        </pattern>
      </defs>
      <rect width="400" height="300" fill="url(#landing-grid)"/>

      {/* Ground */}
      <rect x="0" y="250" width="400" height="50" fill="#E7DED1" opacity="0.6"/>

      {/* Main house */}
      <rect x="80" y="140" width="180" height="110" fill="#FFFCF7" stroke="#3E2723" strokeWidth="2"/>
      {/* Roof */}
      <polygon points="70,140 170,70 290,140" fill="#79554822" stroke="#3E2723" strokeWidth="2"/>
      {/* Roof ridge detail */}
      <line x1="170" y1="70" x2="170" y2="140" stroke="#3E2723" strokeWidth="0.8" strokeDasharray="4 3" opacity="0.3"/>
      {/* Chimney */}
      <rect x="210" y="80" width="18" height="30" fill="#FFFCF7" stroke="#3E2723" strokeWidth="1.5"/>
      {/* Chimney smoke (circles) */}
      {[0, 1, 2].map(i => (
        <circle key={i} cx={219} cy={72 - i*10} r={4 + i*2}
                fill="none" stroke="#78716C" strokeWidth="0.8" opacity={0.3 - i*0.08}/>
      ))}

      {/* Windows upper */}
      {[105, 185].map(x => (
        <g key={x}>
          <rect x={x} y={150} width={28} height={22} fill="#C49A6C22" stroke="#795548" strokeWidth="1.5"/>
          <line x1={x+14} y1={150} x2={x+14} y2={172} stroke="#795548" strokeWidth="0.8"/>
          <line x1={x} y1={161} x2={x+28} y2={161} stroke="#795548" strokeWidth="0.8"/>
        </g>
      ))}

      {/* Door */}
      <rect x="152" y="207" width="36" height="43" fill="#C49A6C33" stroke="#3E2723" strokeWidth="1.5"/>
      <circle cx="183" cy="230" r="3" fill="#C49A6C"/>
      {/* Door arch */}
      <path d="M152,207 Q170,195 188,207" fill="none" stroke="#3E2723" strokeWidth="1"/>

      {/* Steps */}
      <rect x="145" y="248" width="50" height="4" fill="#E7DED1" stroke="#795548" strokeWidth="0.8"/>
      <rect x="148" y="244" width="44" height="4" fill="#E7DED1" stroke="#795548" strokeWidth="0.8"/>

      {/* Garage (right) */}
      <rect x="260" y="185" width="80" height="65" fill="#FFFCF7" stroke="#795548" strokeWidth="1.5"/>
      <rect x="265" y="192" width="70" height="52" fill="#F5F0E8" stroke="#795548" strokeWidth="1"/>
      {[0.33, 0.66].map(f => (
        <line key={f} x1="265" y1={192 + 52*f} x2="335" y2={192 + 52*f}
              stroke="#795548" strokeWidth="0.5"/>
      ))}
      <polygon points="260,185 300,165 340,185" fill="#79554815" stroke="#795548" strokeWidth="1"/>

      {/* Tree (left) */}
      <rect x="38" y="210" width="6" height="40" fill="#795548" opacity="0.6"/>
      <ellipse cx="41" cy="195" rx="22" ry="28" fill="#52796F" opacity="0.5"/>
      <ellipse cx="41" cy="185" rx="15" ry="20" fill="#52796F" opacity="0.6"/>

      {/* Small tree (far right) */}
      <rect x="362" y="225" width="4" height="25" fill="#795548" opacity="0.6"/>
      <ellipse cx="364" cy="215" rx="12" ry="16" fill="#52796F" opacity="0.5"/>

      {/* Walkway */}
      <path d="M170 250 Q170 270 160 290" stroke="#E7DED1" strokeWidth="12" strokeLinecap="round" opacity="0.7"/>

      {/* AI data points floating */}
      {[[320,80],[340,110],[310,120],[355,90]].map(([x,y], i) => (
        <circle key={i} cx={x} cy={y} r={3} fill="#C49A6C" opacity={0.6 - i*0.1}/>
      ))}
      <path d="M310 120 L320 80 L340 110 L355 90" fill="none"
            stroke="#C49A6C" strokeWidth="1" opacity="0.4"/>

      {/* Label */}
      <rect x="80" y="258" width="56" height="14" rx="4" fill="#3E2723" opacity="0.85"/>
      <text x="108" y="268" textAnchor="middle" fontSize="7"
            fill="#C49A6C" fontFamily="Georgia, serif" fontWeight="bold">
        HOMESCAPE AI
      </text>
    </svg>
  )
}

const stats = [
  { value: '1,460+', label: 'Training Properties',    desc: 'Ames, Iowa dataset' },
  { value: '4',      label: 'Regression Algorithms',  desc: 'Compared & tuned' },
  { value: '79',     label: 'Input Features',          desc: 'Raw dataset columns' },
]

const features = [
  { icon: Brain,     title: 'ML-Powered Predictions',    desc: 'Random Forest & Ridge regression trained on 1,460+ real Ames housing records.' },
  { icon: BarChart2, title: 'Model Insights Dashboard',  desc: 'Full evaluation: MAE, RMSE, R², CV scores, residuals, and feature importance.' },
  { icon: Home,      title: 'Live Blueprint Preview',    desc: 'An SVG house drawing that updates in real time as you fill out the form.' },
  { icon: Zap,       title: 'Renovation Simulator',      desc: 'What-if sliders show real price delta for each upgrade — calls the model live.' },
  { icon: TrendingUp,title: 'Valuation Certificate',     desc: 'A styled appraisal certificate with animated price count-up and print option.' },
  { icon: Shield,    title: 'No Fake Numbers',           desc: 'Every metric and prediction comes from actual model training. Zero hardcoding.' },
]

const steps = [
  { n: '01', title: 'Describe Your Property', desc: 'Fill in key details — size, quality, neighborhood, year built.' },
  { n: '02', title: 'Model Runs Instantly',   desc: 'The FastAPI backend loads the trained pipeline and predicts in milliseconds.' },
  { n: '03', title: 'Receive Your Estimate',  desc: 'Get an elegant Valuation Certificate with the real ML prediction.' },
]

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }

export default function Landing() {
  return (
    <div>
      {/* ── HERO ── */}
      <section className="relative overflow-hidden min-h-[88vh] flex items-center blueprint-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <div className="grid lg:grid-cols-2 gap-12 items-center">

            {/* Text side */}
            <motion.div
              initial="hidden" animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
            >
              <motion.div variants={fadeUp}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"/>
                Machine Learning · Regression · React
              </motion.div>

              <motion.h1 variants={fadeUp}
                className="font-serif text-5xl lg:text-6xl font-semibold text-espresso leading-tight mb-6">
                Know the True Value of Your Home.
              </motion.h1>

              <motion.p variants={fadeUp}
                className="text-lg text-muted leading-relaxed mb-8 max-w-lg">
                Intelligent property valuation powered by machine learning.
                Discover what the data says about every home.
              </motion.p>

              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4">
                <Link to="/predict" className="btn-primary inline-flex items-center gap-2 text-base">
                  Estimate Your Property
                  <ArrowRight size={18} />
                </Link>
                <Link to="/insights" className="btn-outline inline-flex items-center gap-2 text-base">
                  <BarChart2 size={18} />
                  View Model Insights
                </Link>
              </motion.div>
            </motion.div>

            {/* Illustration side */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex justify-center lg:justify-end"
            >
              <ArchitecturalIllustration />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="bg-espresso py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
            {stats.map(({ value, label, desc }) => (
              <div key={label}>
                <div className="font-serif text-4xl font-semibold text-gold mb-1">{value}</div>
                <div className="text-white font-medium text-sm mb-0.5">{label}</div>
                <div className="text-white/50 text-xs">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="section-heading mb-3">How It Works</h2>
          <p className="text-muted max-w-xl mx-auto">
            Three steps from property details to data-driven valuation.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map(({ n, title, desc }) => (
            <motion.div key={n}
              initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={fadeUp}
              className="card p-6 relative overflow-hidden">
              <div className="font-mono text-6xl font-bold text-primary/10 absolute right-4 top-2">
                {n}
              </div>
              <div className="font-mono text-xs text-gold mb-3 tracking-widest">STEP {n}</div>
              <h3 className="font-serif text-xl font-semibold text-espresso mb-2">{title}</h3>
              <p className="text-sm text-muted leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="bg-card py-20 border-y border-border blueprint-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="section-heading mb-3">What Makes This Different</h2>
            <p className="text-muted max-w-xl mx-auto">
              Every feature backed by real data. No placeholders, no fake metrics.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <motion.div key={title}
                initial="hidden" whileInView="visible" viewport={{ once: true }}
                variants={fadeUp}
                className="card p-5 hover:shadow-warm transition-shadow duration-200">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <Icon size={20} className="text-primary"/>
                </div>
                <h3 className="font-serif text-lg font-semibold text-espresso mb-2">{title}</h3>
                <p className="text-sm text-muted leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ABOUT SNIPPET ── */}
      <section className="py-20 max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <h2 className="section-heading mb-4">Built on Real Science</h2>
        <p className="text-muted leading-relaxed mb-8">
          This project uses the <strong className="text-htext">Kaggle House Prices — Advanced Regression Techniques</strong> dataset
          (Ames, Iowa, 2006–2010). Four algorithms compete: Linear Regression, Ridge, Decision Tree, and Random Forest.
          The winner is selected by RMSE on a held-out validation set.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {['Python', 'scikit-learn', 'Pandas', 'NumPy', 'FastAPI', 'React', 'Recharts', 'Tailwind CSS'].map(t => (
            <span key={t} className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium border border-primary/15">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-8">
          <Link to="/predict" className="btn-primary inline-flex items-center gap-2">
            Try a Prediction <ArrowRight size={16}/>
          </Link>
        </div>
      </section>
    </div>
  )
}
