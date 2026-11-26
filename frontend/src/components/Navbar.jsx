import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X, Home } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const links = [
  { to: '/',         label: 'Home' },
  { to: '/predict',  label: 'Predict' },
  { to: '/insights', label: 'Model Insights' },
  { to: '/about',    label: 'About' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  return (
    <nav className="sticky top-0 z-50 bg-card/90 backdrop-blur-sm border-b border-border shadow-warm-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden>
              <path d="M16 4L2 16h4v12h8v-7h4v7h8V16h4L16 4z"
                    fill="#795548" stroke="#3E2723" strokeWidth="0.5"/>
              <rect x="12" y="21" width="8" height="7" fill="#C49A6C" opacity="0.6"/>
              <rect x="14" y="12" width="4" height="4" fill="#FFFCF7" stroke="#C49A6C" strokeWidth="0.5"/>
            </svg>
            <span className="font-serif text-xl font-semibold text-espresso tracking-tight">
              HOMESCAPE <span className="text-gold">AI</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'text-primary bg-primary/8 font-semibold'
                      : 'text-muted hover:text-htext hover:bg-border/50'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <Link
              to="/predict"
              className="ml-4 btn-primary text-sm py-2 px-5 inline-flex items-center gap-2"
            >
              <Home size={15} />
              Estimate Your Home
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-lg text-muted hover:text-htext hover:bg-border/50"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-card border-t border-border"
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              {links.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-primary bg-primary/8 font-semibold'
                        : 'text-muted hover:text-htext'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
              <Link
                to="/predict"
                onClick={() => setOpen(false)}
                className="mt-2 btn-primary text-sm text-center"
              >
                Estimate Your Home
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
