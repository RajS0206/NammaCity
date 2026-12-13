import {
  AlertCircle,
  Eye,
  EyeOff,
  HeartHandshake,
  LogIn,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCivic } from '../context/CivicContext'
import { INITIAL_ACCOUNTS } from '../data/bengaluruDemoData'
import type { UserRole } from '../types/civic'

export function LoginPage() {
  const { isSupabaseConnected, signIn, signUp } = useCivic()
  const [searchParams] = useSearchParams()

  const paramRole = searchParams.get('role')
  const paramMode = searchParams.get('mode')

  const [role, setRole] = useState<UserRole>(
    paramRole === 'ngo' ? 'ngo' : 'citizen',
  )
  const [mode, setMode] = useState<'signin' | 'signup'>(
    paramMode === 'signup' ? 'signup' : 'signin',
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Sign Up fields
  const [name, setName] = useState('')
  const [ward, setWard] = useState('Ward 80 · Indiranagar')
  const [organization, setOrganization] = useState('')
  const [bio, setBio] = useState('')
  const [error, setError] = useState('')
  const [infoMsg, setInfoMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (paramRole === 'ngo' || paramRole === 'citizen') {
      setRole(paramRole)
    }
    if (paramMode === 'signup' || paramMode === 'signin') {
      setMode(paramMode)
    }
    setError('')
  }, [paramRole, paramMode])

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfoMsg('')
    if (!email.trim() || !password) {
      setError('Please enter both email and password.')
      return
    }
    setIsSubmitting(true)
    const res = await signIn(email, password, role)
    setIsSubmitting(false)
    if (!res.ok) {
      setError(res.error)
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfoMsg('')
    if (name.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (role === 'ngo' && organization.trim().length < 3) {
      setError('Please enter your NGO / Trust organization name.')
      return
    }
    setIsSubmitting(true)
    const res = await signUp({
      role,
      name,
      email,
      password,
      ward,
      organization: role === 'ngo' ? organization : '',
      bio,
    })
    setIsSubmitting(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    if (res.message) {
      setInfoMsg(res.message)
      setMode('signin')
    }
  }

  return (
    <div className="namma-canvas civic-grid-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Subtle Sunlit Ambient Glow & Skyline Silhouette */}
      <div className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-emerald-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-amber-300/25 blur-3xl" />
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full text-emerald-900/[0.06]"
        fill="currentColor"
      >
        <path d="M0 220V165h70v-32h52v32h38v-55h64v55h34v-28c0-20 18-34 38-34s38 14 38 34v28h44v-76h58v76h50v-44h48v44h56v-64h62v64h48c-16-18-16-46 4-62 18-14 44-10 58 8 18-6 38 4 44 22 6 12 2 24-6 32h48v-52h54v52h46v-86h60v86h46v-40h54v40h72v-60h68v60h98v55H0z" />
      </svg>

      <div className="relative z-10 w-full max-w-md space-y-6">
        {/* Brand Logo Centered on Top */}
        <div className="flex justify-center">
          <img
            src="/images/nammacity-logo.png"
            alt="ನಮ್ಮcity"
            className="h-24 w-auto object-contain drop-shadow-xs sm:h-28"
          />
        </div>

        {/* Auth Card Directly Below Logo */}
        <div className="overflow-hidden rounded-3xl border border-emerald-950/10 bg-white/95 shadow-xl shadow-emerald-950/5 backdrop-blur-sm">
          <div className="namma-ribbon h-1 w-full" />
          <div className="p-6 sm:p-8">
          {/* Account Type Selector */}
          <div>
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Account Type
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setRole('citizen')
                  setError('')
                }}
                className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                  role === 'citizen'
                    ? 'border-emerald-800 bg-emerald-50 ring-1 ring-emerald-700'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-white">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-950">Citizen</p>
                  <p className="text-[11px] text-slate-500">Propose &amp; vote</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('ngo')
                  setError('')
                }}
                className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                  role === 'ngo'
                    ? 'border-teal-800 bg-teal-50 ring-1 ring-teal-700'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-900 text-emerald-100">
                  <HeartHandshake className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-950">Partner NGO</p>
                  <p className="text-[11px] text-slate-500">Review &amp; verify</p>
                </div>
              </button>
            </div>
          </div>

          {/* Sign In / Sign Up Tabs */}
          <div className="mt-5 flex rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setError('')
                setInfoMsg('')
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                mode === 'signin'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setError('')
                setInfoMsg('')
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                mode === 'signup'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
              {infoMsg}
            </div>
          )}

          {mode === 'signin' ? (
            <form onSubmit={handleSignIn} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Password</label>
                <div className="relative mt-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300 py-2.5 pr-10 pl-3.5 text-sm outline-none focus:border-emerald-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {!isSupabaseConnected && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {INITIAL_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setRole(acc.role)
                        setEmail(acc.email)
                        setPassword(acc.password)
                        setError('')
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Fill {acc.role === 'ngo' ? 'NGO' : 'Citizen'} ({acc.name.split(' ')[0]})
                    </button>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-white shadow-sm transition disabled:opacity-60 ${
                  role === 'ngo'
                    ? 'bg-teal-900 hover:bg-teal-800'
                    : 'bg-emerald-900 hover:bg-emerald-800'
                }`}
              >
                <LogIn className="h-4 w-4" />
                {isSubmitting
                  ? 'Signing In...'
                  : `Sign In as ${role === 'ngo' ? 'Partner NGO' : 'Citizen'}`}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="mt-5 space-y-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      role === 'ngo' ? 'e.g., Kavya Nair' : 'e.g., Rohan Kulkarni'
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Bengaluru Ward / Area *
                  </label>
                  <input
                    type="text"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    placeholder="e.g., Ward 80 · Indiranagar"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
                  />
                </div>
              </div>

              {role === 'ngo' && (
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    NGO / Trust Name *
                  </label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g., Bengaluru Urban Lakes Trust"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
                  />
                </div>
              )}

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Password *
                  </label>
                  <div className="relative mt-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pr-10 pl-3.5 text-sm outline-none focus:border-emerald-800"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">
                  Short Bio (Optional)
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={
                    role === 'ngo'
                      ? 'Briefly describe your NGO focus areas...'
                      : 'Share what neighborhood spaces you care about...'
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs outline-none focus:border-emerald-800"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-white shadow-sm transition disabled:opacity-60 ${
                  role === 'ngo'
                    ? 'bg-teal-900 hover:bg-teal-800'
                    : 'bg-emerald-900 hover:bg-emerald-800'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                {isSubmitting
                  ? 'Creating Account...'
                  : `Create ${role === 'ngo' ? 'Partner NGO' : 'Citizen'} Account`}
              </button>
            </form>
          )}
          </div>
        </div>
      </div>
    </div>
  )
}
