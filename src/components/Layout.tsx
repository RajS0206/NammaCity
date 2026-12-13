import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  Camera,
  HeartHandshake,
  LogIn,
  Menu,
  MessageSquare,
  MessageSquareHeart,
  PlusCircle,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCivic } from '../context/CivicContext'

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    state,
    currentUser,
    toast,
    unreadNotificationsCount,
    unreadMessagesCount,
  } = useCivic()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()
  const isLoginPage = pathname === '/login'

  const navLinks = [
    { to: '/feed', label: 'CivicFeed', icon: MessageSquareHeart },
    { to: '/posts', label: 'Posts', icon: Camera },
    ...(state.currentRole !== 'ngo'
      ? [{ to: '/create', label: 'Propose', icon: PlusCircle }]
      : []),
    { to: '/messages', label: 'Messages', icon: MessageSquare },
  ]

  const portalLinks =
    state.isAuthenticated && state.currentRole === 'ngo'
      ? [{ to: '/ngo', label: 'NGO Portal', icon: HeartHandshake }]
      : []

  return (
    <div className="namma-canvas flex min-h-screen flex-col text-[#0F172A]">
      {/* Main Sticky Header */}
      {!isLoginPage && (
        <header className="sticky top-0 z-40 border-b border-emerald-950/10 bg-[#F7FAF6]/85 shadow-[0_2px_20px_-10px_rgba(6,78,59,0.2)] backdrop-blur-xl">
          <div className="namma-ribbon h-[3px] w-full" />
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand Logo */}
          <Link
            to={
              state.isAuthenticated
                ? state.currentRole === 'ngo'
                  ? '/ngo'
                  : '/feed'
                : '/login'
            }
            className="group flex shrink-0 items-center gap-3"
          >
            <img
              src="/images/nammacity-logo.png"
              alt="ನಮ್ಮcity"
              className="h-11 w-auto object-contain transition-transform group-hover:scale-105 sm:h-12"
            />
            <p className="hidden border-l border-emerald-950/15 pl-3 text-[11px] font-medium tracking-wide text-emerald-800 xl:block">
              Your City. Your Ideas. A Better Tomorrow.
            </p>
          </Link>

          {/* Desktop Primary Nav */}
          {!isLoginPage && (
            <nav className="hidden items-center gap-1 lg:flex">
              {navLinks.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-emerald-900 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-emerald-950/5 hover:text-emerald-950'
                      }`
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                    {item.to === '/messages' &&
                      state.isAuthenticated &&
                      unreadMessagesCount > 0 && (
                        <span className="rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                          {unreadMessagesCount}
                        </span>
                      )}
                  </NavLink>
                )
              })}

              {portalLinks.length > 0 && (
                <>
                  <div className="mx-1 h-5 w-px bg-slate-200" />

                  {portalLinks.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                          `inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                            isActive
                              ? 'bg-slate-900 text-amber-300 shadow-xs'
                              : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-950'
                          }`
                        }
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </NavLink>
                    )
                  })}
                </>
              )}
            </nav>
          )}

          {/* Right Utilities: Auth / Messages / Notifications / Profile */}
          <div className="flex items-center gap-2">
            {isLoginPage ? null : state.isAuthenticated ? (
              <>
                {/* Notifications */}
                <Link
                  to="/notifications"
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-emerald-700 hover:text-emerald-900"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </Link>

                {/* Signed-in Profile */}
                <Link
                  to="/profile"
                  aria-label="Profile and Saved Items"
                  className="hidden h-9 items-center gap-2 rounded-xl border border-emerald-900/20 bg-white px-2.5 text-xs font-semibold text-slate-900 transition hover:border-emerald-700 sm:inline-flex"
                >
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="h-5 w-5 rounded-md object-cover"
                    />
                  ) : (
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold ${currentUser.accentBg}`}
                    >
                      {currentUser.avatarInitials}
                    </span>
                  )}
                  <span className="hidden max-w-28 truncate md:inline">
                    {currentUser.name}
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </Link>
                <Link
                  to="/login?mode=signup"
                  className="hidden h-9 items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-800 sm:inline-flex"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Sign Up
                </Link>
              </>
            )}

            {/* Mobile Toggle */}
            {!isLoginPage && (
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Toggle Menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {!isLoginPage && mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
            >
              <div className="grid grid-cols-2 gap-2">
                {[
                  ...navLinks,
                  ...portalLinks,
                  ...(state.isAuthenticated
                    ? [{ to: '/profile', label: 'Profile & Saved', icon: User }]
                    : [
                        { to: '/login', label: 'Sign In', icon: LogIn },
                        { to: '/login?mode=signup', label: 'Sign Up', icon: UserPlus },
                      ]),
                ].map(
                  (item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                            isActive
                              ? 'bg-emerald-900 text-white'
                              : 'bg-slate-50 text-slate-700'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </NavLink>
                    )
                  },
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className={`fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold shadow-2xl ${
              toast.tone === 'amber'
                ? 'bg-amber-500 text-slate-950'
                : toast.tone === 'navy'
                  ? 'bg-slate-900 text-amber-200'
                  : 'bg-emerald-900 text-white'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
