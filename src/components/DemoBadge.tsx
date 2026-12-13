import {
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import type { NGORecommendation, ProposalStatus, UserRole } from '../types/civic'

export function RoleBadge({
  role,
  label,
}: {
  role: UserRole
  label?: string
}) {
  const styles: Record<
    UserRole,
    { bg: string; icon: React.ReactNode; defaultLabel: string }
  > = {
    citizen: {
      bg: 'bg-emerald-50 text-emerald-900 border-emerald-200',
      icon: <UserCheck className="h-3.5 w-3.5 text-emerald-700" />,
      defaultLabel: 'Verified Citizen',
    },
    ngo: {
      bg: 'bg-teal-50 text-teal-900 border-teal-200',
      icon: <HeartHandshake className="h-3.5 w-3.5 text-teal-700" />,
      defaultLabel: 'Partner NGO',
    },
  }
  const cfg = styles[role] ?? styles.citizen
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.bg}`}
    >
      {cfg.icon}
      {label || cfg.defaultLabel}
    </span>
  )
}

export function StageBadge({ stage }: { stage: ProposalStatus }) {
  const colorMap: Record<ProposalStatus, string> = {
    Submitted: 'bg-slate-100 text-slate-800 border-slate-200',
    'Under Verification': 'bg-sky-50 text-sky-900 border-sky-200',
    'Community Review': 'bg-amber-50 text-amber-900 border-amber-200',
    'Forwarded to Authority': 'bg-indigo-50 text-indigo-900 border-indigo-200',
    'Under Evaluation': 'bg-blue-50 text-blue-900 border-blue-200',
    Approved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    'Awaiting Funding': 'bg-amber-100 text-amber-900 border-amber-300',
    'Ready for Implementation': 'bg-teal-100 text-teal-900 border-teal-300',
    'In Progress': 'bg-emerald-700 text-white border-emerald-800',
    Completed: 'bg-emerald-900 text-emerald-50 border-emerald-950',
    Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${colorMap[stage]}`}
    >
      {stage === 'Completed' || stage === 'Approved' ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : stage === 'Rejected' ? (
        <AlertTriangle className="h-3 w-3" />
      ) : (
        <ShieldCheck className="h-3 w-3 opacity-75" />
      )}
      {stage}
    </span>
  )
}

export function NGOBackedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-900">
      <HeartHandshake className="h-3 w-3 text-teal-700" />
      NGO Backed
    </span>
  )
}

export function NGORecommendationBadge({
  recommendation = 'Recommended',
}: {
  recommendation?: NGORecommendation
}) {
  const styles: Record<NGORecommendation, string> = {
    Recommended: 'border-emerald-300 bg-emerald-100 text-emerald-900',
    'Needs Ecological Revision': 'border-amber-300 bg-amber-100 text-amber-900',
    'Not Feasible': 'border-rose-300 bg-rose-100 text-rose-900',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${styles[recommendation]}`}
    >
      {recommendation}
    </span>
  )
}
