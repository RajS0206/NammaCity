import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Heart,
  HeartHandshake,
  MapPin,
  MessageSquare,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthGateCard } from '../components/AuthGateCard'
import { NGORecommendationBadge, RoleBadge } from '../components/DemoBadge'
import { NGOAssessmentForm } from '../components/NGOAssessmentForm'
import { useCivic } from '../context/CivicContext'
import type { NGOWorkStatus, Proposal } from '../types/civic'

type SortKey = 'priority' | 'likes' | 'newest'
type QueueFilter = 'all' | 'open' | 'mine' | 'completed'

const WORK_STEPS: Exclude<NGOWorkStatus, 'Open'>[] = [
  'Accepted',
  'Planning',
  'In Progress',
  'Completed',
]

function getWorkStatus(proposal: Proposal): NGOWorkStatus {
  if (proposal.ngoWorkStatus) return proposal.ngoWorkStatus
  if (proposal.stage === 'Completed') return 'Completed'
  if (proposal.assignedNgoId) return 'Accepted'
  return 'Open'
}

const WORK_STATUS_BADGE: Record<NGOWorkStatus, string> = {
  Open: 'border-slate-200 bg-slate-100 text-slate-700',
  Accepted: 'border-teal-200 bg-teal-50 text-teal-900',
  Planning: 'border-amber-200 bg-amber-50 text-amber-900',
  'In Progress': 'border-sky-200 bg-sky-50 text-sky-900',
  Completed: 'border-emerald-200 bg-emerald-100 text-emerald-900',
}

export function NGOPortalPage() {
  const navigate = useNavigate()
  const {
    state,
    currentUser,
    takeProposal,
    updateNgoWork,
    releaseProposal,
    openOrCreateProposalThread,
  } = useCivic()

  const [searchQuery, setSearchQuery] = useState('')
  const [filterMode, setFilterMode] = useState<QueueFilter>('all')
  const [sortKey, setSortKey] = useState<SortKey>('priority')
  const [selectedId, setSelectedId] = useState<string>(state.proposals[0]?.id ?? '')

  // Workbench form state
  const [workStatus, setWorkStatus] = useState<NGOWorkStatus>('Accepted')
  const [progressNote, setProgressNote] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [showAssessmentForm, setShowAssessmentForm] = useState(false)

  const filteredProposals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = state.proposals.filter((p) => {
      const status = getWorkStatus(p)
      if (filterMode === 'open' && Boolean(p.assignedNgoId)) return false
      if (
        filterMode === 'mine' &&
        (p.assignedNgoId !== currentUser.id || status === 'Completed')
      ) {
        return false
      }
      if (filterMode === 'completed' && status !== 'Completed') return false
      if (
        q &&
        !`${p.title} ${p.ward} ${p.locationName} ${p.category} ${p.authorName}`
          .toLowerCase()
          .includes(q)
      ) {
        return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortKey === 'likes') return b.likes - a.likes
      if (sortKey === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
      return b.starredCount * 2 + b.likes - (a.starredCount * 2 + a.likes)
    })
  }, [state.proposals, searchQuery, filterMode, sortKey, currentUser.id])

  const selectedProposal =
    state.proposals.find((p) => p.id === selectedId) ??
    filteredProposals[0] ??
    state.proposals[0]

  useEffect(() => {
    if (!selectedProposal) return
    const status = getWorkStatus(selectedProposal)
    setWorkStatus(status === 'Open' ? 'Accepted' : status)
    setProgressNote(selectedProposal.ngoProgressNote ?? '')
    setTargetDate(selectedProposal.ngoTargetDate ?? '')
    setShowAssessmentForm(false)
  }, [selectedProposal])

  const totalCount = state.proposals.length
  const openCount = state.proposals.filter((p) => !p.assignedNgoId).length
  const myActiveCount = state.proposals.filter(
    (p) => p.assignedNgoId === currentUser.id && getWorkStatus(p) !== 'Completed',
  ).length
  const completedCount = state.proposals.filter(
    (p) => getWorkStatus(p) === 'Completed',
  ).length

  if (!state.isAuthenticated || state.currentRole !== 'ngo') {
    return (
      <AuthGateCard
        role="ngo"
        title="Partner NGO Account Required"
        description={
          state.isAuthenticated
            ? 'You are signed in as a Citizen. Sign in with a Partner NGO account to claim civic proposals, manage execution milestones, and publish field assessments.'
            : 'Sign in or register as a Partner NGO to claim civic proposals, manage execution milestones, and publish field assessments.'
        }
      />
    )
  }

  const selectedStatus = selectedProposal ? getWorkStatus(selectedProposal) : 'Open'
  const isTakenByOther =
    Boolean(selectedProposal?.assignedNgoId) &&
    selectedProposal?.assignedNgoId !== currentUser.id

  const handleSaveWorkUpdate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProposal) return
    updateNgoWork(selectedProposal.id, workStatus, progressNote, targetDate)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Executive NGO Operations Header */}
      <section className="namma-hero-banner relative overflow-hidden rounded-3xl p-6 text-white shadow-lg sm:p-8">
        <div className="civic-grid-bg pointer-events-none absolute inset-0 opacity-20" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-xs">
                <HeartHandshake className="h-3.5 w-3.5" />
                NGO Operations Portal
              </span>
              <RoleBadge role="ngo" label={currentUser.name} />
            </div>
            <h1 className="mt-2.5 font-serif text-2xl font-bold text-white sm:text-3xl">
              {currentUser.organization}
            </h1>
            <p className="mt-1 text-xs text-emerald-100/85">
              Review all citizen proposals, claim projects for your team, and publish execution updates &amp; ecological assessments.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center backdrop-blur-xs">
              <p className="font-mono text-xl font-bold text-white">{totalCount}</p>
              <p className="text-[11px] font-semibold text-emerald-100/80">All Proposals</p>
            </div>
            <div className="rounded-2xl border border-amber-300/30 bg-amber-400/15 px-4 py-3 text-center backdrop-blur-xs">
              <p className="font-mono text-xl font-bold text-amber-200">{openCount}</p>
              <p className="text-[11px] font-semibold text-amber-100/90">Available</p>
            </div>
            <div className="rounded-2xl border border-teal-300/30 bg-teal-400/15 px-4 py-3 text-center backdrop-blur-xs">
              <p className="font-mono text-xl font-bold text-teal-200">{myActiveCount}</p>
              <p className="text-[11px] font-semibold text-teal-100/90">Active Work</p>
            </div>
            <div className="rounded-2xl border border-emerald-300/30 bg-emerald-400/15 px-4 py-3 text-center backdrop-blur-xs">
              <p className="font-mono text-xl font-bold text-emerald-200">{completedCount}</p>
              <p className="text-[11px] font-semibold text-emerald-100/90">Completed</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Queue & Project Workbench */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Every Proposal Queue */}
        <div className="space-y-4 lg:col-span-6">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search proposals, wards, or citizens..."
                  className="w-full rounded-xl bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                aria-label="Sort proposals"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="priority">Sort: Highest Priority</option>
                <option value="likes">Sort: Most Liked</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', `All Proposals (${totalCount})`],
                  ['open', `Available (${openCount})`],
                  ['mine', `My Active (${myActiveCount})`],
                  ['completed', `Completed (${completedCount})`],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilterMode(mode)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    filterMode === mode
                      ? 'bg-teal-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredProposals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
                No proposals match this filter.
              </div>
            ) : (
              filteredProposals.map((p) => {
                const isSelected = selectedProposal?.id === p.id
                const status = getWorkStatus(p)
                const ownedByMe = p.assignedNgoId === currentUser.id

                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={`cursor-pointer rounded-2xl border p-4 transition ${
                      isSelected
                        ? 'border-teal-800 bg-teal-50/50 shadow-sm ring-1 ring-teal-700/20'
                        : 'border-slate-200 bg-white hover:border-teal-600/40'
                    }`}
                  >
                    <div className="flex gap-3.5">
                      <img
                        src={p.beforeImage}
                        alt={p.title}
                        className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-teal-800">
                            {p.ward}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${WORK_STATUS_BADGE[status]}`}
                          >
                            {status}
                          </span>
                        </div>

                        <h2 className="mt-1 line-clamp-1 text-sm font-bold text-slate-950">
                          {p.title}
                        </h2>

                        <p className="mt-0.5 text-xs text-slate-500">
                          By <span className="font-semibold text-slate-700">{p.authorName}</span> · {p.category}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                              {p.starredCount}
                            </span>
                            <span className="inline-flex items-center gap-1 text-rose-600">
                              <Heart className="h-3.5 w-3.5" />
                              {p.likes}
                            </span>
                          </div>

                          {!p.assignedNgoId ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                takeProposal(p.id)
                                setSelectedId(p.id)
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-900 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-teal-800"
                            >
                              <Briefcase className="h-3.5 w-3.5" />
                              Take Proposal
                            </button>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                                ownedByMe ? 'text-teal-900' : 'text-slate-600'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {ownedByMe ? 'Taken by You' : p.assignedNgoName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right: Selected Proposal Execution Workbench */}
        <div className="lg:col-span-6">
          {selectedProposal && (
            <div className="sticky top-24 space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
              {/* Selected Proposal Summary */}
              <div className="space-y-3 border-b border-slate-100 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${WORK_STATUS_BADGE[selectedStatus]}`}
                  >
                    Status: {selectedStatus}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const threadId = openOrCreateProposalThread(selectedProposal.id)
                        navigate(`/messages?thread=${threadId}`)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-900 transition hover:bg-teal-100"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Message Citizen
                    </button>
                    <Link
                      to={`/proposals/${selectedProposal.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Details
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                <div className="flex gap-4">
                  <img
                    src={selectedProposal.beforeImage}
                    alt={selectedProposal.title}
                    className="h-24 w-28 shrink-0 rounded-2xl border border-slate-200 object-cover"
                  />
                  <div className="min-w-0">
                    <h2 className="font-serif text-xl font-bold text-slate-950">
                      {selectedProposal.title}
                    </h2>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-amber-600" />
                      {selectedProposal.locationName} ({selectedProposal.ward})
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Proposed by <strong className="text-slate-800">{selectedProposal.authorName}</strong>
                    </p>
                  </div>
                </div>

                <div className="grid gap-2.5 rounded-2xl bg-slate-50 p-3.5 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-bold text-slate-500 uppercase text-[10px]">
                      Site Issue
                    </p>
                    <p className="mt-1 line-clamp-3 leading-relaxed text-slate-700">
                      {selectedProposal.problemDescription}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-emerald-800 uppercase text-[10px]">
                      Suggested Solution
                    </p>
                    <p className="mt-1 line-clamp-3 leading-relaxed text-slate-700">
                      {selectedProposal.suggestedImprovements}
                    </p>
                  </div>
                </div>
              </div>

              {/* Execution Ownership Section */}
              {!selectedProposal.assignedNgoId ? (
                <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-900 text-amber-300">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm font-bold text-slate-950">
                        Available for NGO Ownership
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Take this proposal to assign <strong>{currentUser.organization}</strong> as the lead NGO, notify {selectedProposal.authorName}, and track planning &amp; on-ground execution here.
                      </p>
                      <button
                        type="button"
                        onClick={() => takeProposal(selectedProposal.id)}
                        className="mt-3.5 inline-flex items-center gap-2 rounded-xl bg-teal-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800"
                      >
                        <Briefcase className="h-4 w-4 text-amber-300" />
                        Take This Proposal &amp; Start Work
                      </button>
                    </div>
                  </div>
                </div>
              ) : isTakenByOther ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-bold text-slate-900">
                    Managed by {selectedProposal.assignedNgoName}
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    Lead: {selectedProposal.assignedNgoLead} · Current Status: <strong>{selectedStatus}</strong>
                  </p>
                  {selectedProposal.ngoProgressNote && (
                    <p className="mt-2 rounded-xl border border-slate-200 bg-white p-3 text-slate-700">
                      {selectedProposal.ngoProgressNote}
                    </p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveWorkUpdate} className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                      <ClipboardList className="h-4 w-4 text-teal-800" />
                      NGO Execution Workspace
                    </h3>
                    {selectedStatus !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => releaseProposal(selectedProposal.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-700"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Release Proposal
                      </button>
                    )}
                  </div>

                  {/* 4-Step Progress Bar */}
                  <div className="grid grid-cols-4 gap-2">
                    {WORK_STEPS.map((step, idx) => {
                      const currentIdx = WORK_STEPS.indexOf(
                        selectedStatus === 'Open' ? 'Accepted' : selectedStatus,
                      )
                      const reached = idx <= currentIdx
                      return (
                        <div key={step} className="space-y-1">
                          <div
                            className={`h-2 rounded-full ${
                              reached ? 'bg-teal-800' : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`text-center text-[10px] font-bold ${
                              reached ? 'text-teal-950' : 'text-slate-400'
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      )
                    })}
                  </div>

                  {/* Status Selector */}
                  <div>
                    <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                      Update Work Stage
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {WORK_STEPS.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setWorkStatus(st)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            workStatus === st
                              ? 'border-teal-900 bg-teal-900 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Target Date & Progress Note */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                        <Calendar className="h-3 w-3 text-teal-700" />
                        Target Date
                      </label>
                      <input
                        type="date"
                        value={targetDate}
                        onChange={(e) => setTargetDate(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-700"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                        Field Progress / Milestone Note
                      </label>
                      <textarea
                        rows={2}
                        value={progressNote}
                        onChange={(e) => setProgressNote(e.target.value)}
                        placeholder="Describe site survey findings, volunteer schedule, materials, or completion status..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-700"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-xl bg-emerald-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
                    >
                      Save Work Update
                    </button>
                  </div>
                </form>
              )}

              {/* Ecological & Community Assessments */}
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">
                    Ecological &amp; Community Assessments ({selectedProposal.ngoAssessments.length})
                  </p>
                  {!isTakenByOther && (
                    <button
                      type="button"
                      onClick={() => setShowAssessmentForm((v) => !v)}
                      className="rounded-xl bg-teal-50 px-3 py-1.5 text-[11px] font-bold text-teal-900 hover:bg-teal-100"
                    >
                      {showAssessmentForm ? 'Close Assessment' : '+ Add Field Assessment'}
                    </button>
                  )}
                </div>

                {showAssessmentForm && (
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
                    <NGOAssessmentForm
                      proposalId={selectedProposal.id}
                      onSubmitted={() => setShowAssessmentForm(false)}
                    />
                  </div>
                )}

                {selectedProposal.ngoAssessments.length > 0 && (
                  <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                    {selectedProposal.ngoAssessments.map((a) => (
                      <div key={a.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold">
                          <NGORecommendationBadge recommendation={a.recommendation} />
                          <div className="flex gap-2">
                            <span className="text-emerald-900">Eco: {a.ecologicalScore}/100</span>
                            <span className="text-amber-800">Impact: {a.communityImpactScore}/100</span>
                          </div>
                        </div>
                        <p className="mt-1.5 text-slate-700">{a.feasibilitySummary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
