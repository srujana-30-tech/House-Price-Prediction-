import { Link } from 'react-router-dom'
import { Github, ExternalLink } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-espresso text-white/80 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden>
                <path d="M16 4L2 16h4v12h8v-7h4v7h8V16h4L16 4z"
                      fill="#C49A6C"/>
              </svg>
              <span className="font-serif text-xl font-semibold text-white">
                HOMESCAPE <span className="text-gold">AI</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-white/60 max-w-xs">
              Intelligent property valuation powered by machine learning.
              Built on the Ames, Iowa housing dataset using scikit-learn.
            </p>
            <p className="text-xs text-white/40 mt-3">
              Prices reflect Ames, Iowa market conditions 2006–2010. Not current market valuations.
            </p>
          </div>

          {/* Nav */}
          <div>
            <h3 className="font-serif font-semibold text-white text-sm mb-3">Navigation</h3>
            <ul className="space-y-2 text-sm">
              {[['/', 'Home'], ['/predict', 'Predict'], ['/insights', 'Model Insights'], ['/about', 'About']].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="text-white/60 hover:text-gold transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tech */}
          <div>
            <h3 className="font-serif font-semibold text-white text-sm mb-3">Tech Stack</h3>
            <ul className="space-y-1 text-xs text-white/50">
              {['Python 3.10+', 'scikit-learn', 'Pandas & NumPy', 'FastAPI + Uvicorn', 'React 18 + Vite', 'Tailwind CSS', 'Recharts'].map(t => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <span>© 2024 HOMESCAPE AI. Built for learning and portfolio purposes.</span>
          <a
            href="https://www.kaggle.com/competitions/house-prices-advanced-regression-techniques"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-gold transition-colors"
          >
            <ExternalLink size={12} /> Kaggle Dataset
          </a>
        </div>
      </div>
    </footer>
  )
}
