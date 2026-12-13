import {
  Bell,
  CheckCheck,
  Heart,
  HeartHandshake,
  Star,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AuthGateCard } from '../components/AuthGateCard'
import { useCivic } from '../context/CivicContext'

export function NotificationsPage() {
  const { state, myNotifications, markNotificationRead, markAllNotificationsRead } = useCivic()

  if (!state.isAuthenticated) {
    return (
      <AuthGateCard
        title="Sign in to view Notifications"
        description="Sign in or create an account to view likes, priority stars, and NGO acceptances."
      />
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-bold text-slate-950">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Personal alerts for likes, priority stars, and NGO acceptances on your proposals and posts.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          <CheckCheck className="h-4 w-4 text-emerald-700" />
          Mark All Read
        </button>
      </div>

      <div className="space-y-3">
        {myNotifications.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No notifications for this account yet.
          </div>
        ) : (
          myNotifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition sm:flex-row sm:items-center ${
                notif.read
                  ? 'border-slate-200 bg-white'
                  : 'border-amber-300 bg-amber-50/50 shadow-xs'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  {notif.type === 'like' ? (
                    <Heart className="h-4 w-4 text-rose-600" />
                  ) : notif.type === 'star' ? (
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  ) : (
                    <HeartHandshake className="h-4 w-4 text-teal-700" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-950">{notif.title}</p>
                    {!notif.read && (
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{notif.message}</p>
                  <p className="mt-1 font-mono text-[10px] text-slate-400">
                    {new Date(notif.timestamp).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!notif.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(notif.id)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Mark Read
                  </button>
                )}
                <Link
                  to={notif.linkTo}
                  onClick={() => markNotificationRead(notif.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800"
                >
                  <Bell className="h-3 w-3" />
                  Open
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
