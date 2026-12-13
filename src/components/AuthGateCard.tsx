import { HeartHandshake, Lock, LogIn, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'

export function AuthGateCard({
  title,
  description,
  role,
  secondaryTo = '/feed',
  secondaryLabel = 'Back to CivicFeed',
}: {
  title: string
  description: string
  role?: 'citizen' | 'ngo'
  secondaryTo?: string
  secondaryLabel?: string
}) {
  const loginUrl = role ? `/login?role=${role}` : '/login'
  const signupUrl = role
    ? `/login?role=${role}&mode=signup`
    : '/login?mode=signup'

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
            role === 'ngo'
              ? 'bg-teal-50 text-teal-800'
              : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {role === 'ngo' ? (
            <HeartHandshake className="h-6 w-6" />
          ) : (
            <Lock className="h-6 w-6" />
          )}
        </div>
        <h1 className="mt-4 font-serif text-2xl font-bold text-slate-950">
          {title}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={loginUrl}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white transition ${
              role === 'ngo'
                ? 'bg-teal-900 hover:bg-teal-800'
                : 'bg-emerald-900 hover:bg-emerald-800'
            }`}
          >
            <LogIn className="h-4 w-4" />
            {role === 'ngo' ? 'Sign In as Partner NGO' : 'Sign In'}
          </Link>
          <Link
            to={signupUrl}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <UserPlus className="h-4 w-4" />
            Sign Up
          </Link>
          <Link
            to={secondaryTo}
            className="inline-flex items-center rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </div>
  )
}
