import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Calendar,
  Heart,
  HeartHandshake,
  MapPin,
  MessageCircle,
  MessageSquare,
  Share2,
  Star,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BeforeAfterSlider } from '../components/BeforeAfterSlider'
import {
  NGOBackedBadge,
  NGORecommendationBadge,
  RoleBadge,
  StageBadge,
} from '../components/DemoBadge'
import { useCivic } from '../context/CivicContext'
import type { NGOWorkStatus } from '../types/civic'

const PROGRESS_STEPS: { key: 'Submitted' | Exclude<NGOWorkStatus, 'Open'>; label: string }[] = [
  { key: 'Submitted', label: 'Submitted' },
  { key: 'Accepted', label: 'Accepted' },
  { key: 'Planning', label: 'Planning' },
  { key: 'In Progress', label: 'In Progress' },
  { key: 'Completed', label: 'Completed' },
]

export function ProposalDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    state,
    currentUser,
    toggleProposalLike,
    toggleProposalStar,
    toggleProposalBookmark,
    addProposalComment,
    openOrCreateProposalThread,
    showToast,
  } = useCivic()

  const proposal = state.proposals.find((p) => p.id === id) ?? state.proposals[0]
  const [commentText, setCommentText] = useState('')
  const [replyingToId, setReplyingToId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [viewMode, setViewMode] = useState<'slider' | 'gallery'>('slider')
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const [activeAfterIndex, setActiveAfterIndex] = useState(0)

  if (!proposal) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-slate-900">Proposal not found.</p>
        <Link to="/feed" className="mt-4 inline-block text-sm font-bold text-emerald-800">
          Return to CivicFeed
        </Link>
      </div>
    )
  }

  const workStatus = proposal.ngoWorkStatus ?? (proposal.stage === 'Completed' ? 'Completed' : 'Open')
  const currentStepKey =
    proposal.stage === 'Completed' || workStatus === 'Completed'
      ? 'Completed'
      : workStatus === 'In Progress' || proposal.stage === 'In Progress'
        ? 'In Progress'
        : workStatus === 'Planning'
          ? 'Planning'
          : workStatus === 'Accepted' || proposal.assignedNgoId
            ? 'Accepted'
            : 'Submitted'
  const currentStepIndex = PROGRESS_STEPS.findIndex((s) => s.key === currentStepKey)

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/feed"
          state={{ restoreFeedPosition: true }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to CivicFeed
        </Link>
      </div>

      {/* Main Hero Card */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md">
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
                {proposal.category}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                <MapPin className="h-3.5 w-3.5" />
                {proposal.locationName} ({proposal.ward})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {proposal.ngoSupported && <NGOBackedBadge />}
              <StageBadge stage={proposal.stage} />
            </div>
          </div>

          <h1 className="mt-4 font-serif text-3xl font-bold text-slate-950 sm:text-4xl">
            {proposal.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900 text-xs font-bold text-white">
                {proposal.authorName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {proposal.authorName}
                  </span>
                  <RoleBadge role={proposal.authorRole} label={proposal.authorBadge} />
                </div>
                <p className="text-xs text-slate-500">
                  Submitted {new Date(proposal.createdAt).toLocaleDateString('en-IN')} · Est. Budget: {proposal.estimatedBudgetDemo}
                </p>
              </div>
            </div>

            {/* Engagement Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleProposalLike(proposal.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  proposal.likedByMe
                    ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Heart className={`h-4 w-4 ${proposal.likedByMe ? 'fill-rose-600' : ''}`} />
                Like ({proposal.likes})
              </button>

              <button
                type="button"
                onClick={() => toggleProposalStar(proposal.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  proposal.starredByMe
                    ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Star className={`h-4 w-4 ${proposal.starredByMe ? 'fill-amber-500 text-amber-600' : ''}`} />
                Priority Star ({proposal.starredCount})
              </button>

              <button
                type="button"
                onClick={() => toggleProposalBookmark(proposal.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  proposal.bookmarkedByMe
                    ? 'bg-emerald-900 text-amber-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${proposal.bookmarkedByMe ? 'fill-amber-300' : ''}`} />
                {proposal.bookmarkedByMe ? 'Saved' : 'Save'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!state.isAuthenticated) {
                    navigate('/login')
                    return
                  }
                  const threadId = openOrCreateProposalThread(proposal.id)
                  navigate(`/messages?thread=${threadId}`)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-900 transition hover:bg-teal-100"
              >
                <MessageSquare className="h-4 w-4" />
                {state.isAuthenticated && state.currentRole === 'ngo'
                  ? 'Message Author'
                  : 'Message NGO'}
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href).catch(() => {})
                  showToast('Proposal link copied!')
                }}
                className="rounded-xl bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
                aria-label="Share proposal"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Visual Evidence / Conceptual Comparison */}
          <div className="mt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Site Evidence &amp; Conceptual Vision
              </h2>
              {proposal.afterImage && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('slider')}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      viewMode === 'slider'
                        ? 'bg-emerald-900 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Compare Slider
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('gallery')}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      viewMode === 'gallery'
                        ? 'bg-emerald-900 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Side by Side
                  </button>
                </div>
              )}
            </div>

            {proposal.afterImage && viewMode === 'slider' ? (
              <BeforeAfterSlider
                beforeSrc={
                  (proposal.beforeImages && proposal.beforeImages[activePhotoIndex]) ||
                  proposal.beforeImage
                }
                afterSrc={
                  (proposal.afterImages && proposal.afterImages[activeAfterIndex]) ||
                  proposal.afterImage
                }
                beforeLabel="Original Site Condition"
                afterLabel="Proposed Vision"
                heightClass="h-72 sm:h-[420px]"
              />
            ) : (
              <div className={`grid gap-4 ${proposal.afterImage ? 'md:grid-cols-2' : ''}`}>
                <div className="overflow-hidden rounded-2xl border border-slate-200">
                  <img
                    src={
                      (proposal.beforeImages && proposal.beforeImages[activePhotoIndex]) ||
                      proposal.beforeImage
                    }
                    alt="Original site condition"
                    className="h-72 w-full object-cover sm:h-80"
                  />
                  <p className="bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                    Current Site Photo
                    {proposal.beforeImages && proposal.beforeImages.length > 1
                      ? ` (${activePhotoIndex + 1} of ${proposal.beforeImages.length})`
                      : ''}
                  </p>
                </div>
                {proposal.afterImage && (
                  <div className="overflow-hidden rounded-2xl border border-emerald-200">
                    <img
                      src={
                        (proposal.afterImages && proposal.afterImages[activeAfterIndex]) ||
                        proposal.afterImage
                      }
                      alt="Proposed transformation render"
                      className="h-72 w-full object-cover sm:h-80"
                    />
                    <p className="bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
                      {proposal.aiConceptNote || 'Suggested Vision Photo'}
                      {proposal.afterImages && proposal.afterImages.length > 1
                        ? ` (${activeAfterIndex + 1} of ${proposal.afterImages.length})`
                        : ''}
                    </p>
                  </div>
                )}
              </div>
            )}

            {((proposal.beforeImages && proposal.beforeImages.length > 1) ||
              (proposal.afterImages && proposal.afterImages.length > 1)) && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {proposal.beforeImages && proposal.beforeImages.length > 1 && (
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-slate-500 uppercase">
                      Current Site Photos ({proposal.beforeImages.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {proposal.beforeImages.map((src, idx) => (
                        <button
                          key={`${proposal.id}-photo-${idx}`}
                          type="button"
                          onClick={() => setActivePhotoIndex(idx)}
                          className={`overflow-hidden rounded-xl border-2 transition ${
                            activePhotoIndex === idx
                              ? 'border-slate-900 shadow-xs'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`Site angle ${idx + 1}`}
                            className="h-14 w-20 object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {proposal.afterImages && proposal.afterImages.length > 1 && (
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-emerald-800 uppercase">
                      Suggested Vision Photos ({proposal.afterImages.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {proposal.afterImages.map((src, idx) => (
                        <button
                          key={`${proposal.id}-after-${idx}`}
                          type="button"
                          onClick={() => setActiveAfterIndex(idx)}
                          className={`overflow-hidden rounded-xl border-2 transition ${
                            activeAfterIndex === idx
                              ? 'border-emerald-800 shadow-xs'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`Suggested angle ${idx + 1}`}
                            className="h-14 w-20 object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Problem, Solution, Expected Benefit */}
          <div
            className={`mt-8 grid gap-5 ${
              proposal.expectedBenefit ? 'md:grid-cols-3' : 'md:grid-cols-2'
            }`}
          >
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAF7] p-5">
              <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Original Problem
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {proposal.problemDescription}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
              <h3 className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
                Suggested Solution
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {proposal.suggestedImprovements}
              </p>
            </div>
            {proposal.expectedBenefit && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5">
                <h3 className="text-xs font-bold tracking-wider text-amber-800 uppercase">
                  Expected Community Benefit
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-800">
                  {proposal.expectedBenefit}
                </p>
              </div>
            )}
          </div>

          {/* Structured Site Address */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-700" />
              <h3 className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Site Location &amp; Address
              </h3>
            </div>
            <div className="mt-3 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="font-semibold text-slate-500">Site / Place</p>
                <p className="mt-0.5 font-bold text-slate-950">
                  {proposal.locationName}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Street Address</p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {proposal.address?.streetAddress || proposal.locationName}
                </p>
                {proposal.address?.landmark && (
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Landmark: {proposal.address.landmark}
                  </p>
                )}
              </div>
              <div>
                <p className="font-semibold text-slate-500">Ward / Locality</p>
                <p className="mt-0.5 font-semibold text-emerald-900">
                  {proposal.address?.ward || proposal.ward}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">City &amp; PIN Code</p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {proposal.address
                    ? `${proposal.address.city}, ${proposal.address.state} — ${proposal.address.pincode}`
                    : 'Bengaluru, Karnataka'}
                </p>
                {typeof proposal.address?.latitude === 'number' &&
                  typeof proposal.address?.longitude === 'number' && (
                    <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                      GPS: {proposal.address.latitude.toFixed(4)},{' '}
                      {proposal.address.longitude.toFixed(4)}
                    </p>
                  )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NGO Assessment & Community Discussion */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* NGO Ownership & Assessments Summary */}
          <section className="rounded-3xl border border-teal-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartHandshake className="h-5 w-5 text-teal-700" />
                <h2 className="text-lg font-bold text-slate-950">
                  NGO Ownership &amp; Assessments
                </h2>
              </div>
              {state.isAuthenticated && state.currentRole === 'ngo' && (
                <Link
                  to="/ngo"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-900 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-teal-800"
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  Manage in NGO Portal →
                </Link>
              )}
            </div>

            {proposal.assignedNgoName ? (
              <div className="mt-4 rounded-2xl border border-teal-100 bg-teal-50/60 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-teal-950">
                    Taken by {proposal.assignedNgoName}
                    {proposal.assignedNgoLead ? ` · Lead: ${proposal.assignedNgoLead}` : ''}
                  </p>
                  <span className="rounded-full bg-teal-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                    {workStatus === 'Open' ? 'Accepted' : workStatus}
                  </span>
                </div>
                {proposal.ngoProgressNote && (
                  <p className="mt-2 leading-relaxed text-slate-700">
                    {proposal.ngoProgressNote}
                  </p>
                )}
                {proposal.ngoTargetDate && (
                  <p className="mt-2 inline-flex items-center gap-1 font-semibold text-teal-900">
                    <Calendar className="h-3.5 w-3.5" />
                    Target completion: {proposal.ngoTargetDate}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Open for NGO uptake — no Partner NGO has claimed this proposal yet.
              </p>
            )}

            {proposal.ngoAssessments.length > 0 && (
              <div className="mt-4 space-y-3">
                {proposal.ngoAssessments.map((a) => (
                  <div key={a.id} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-teal-950">
                          {a.ngoName} · {a.assessorName}
                        </span>
                        <NGORecommendationBadge recommendation={a.recommendation} />
                      </div>
                      <div className="flex gap-2 font-mono text-[11px] font-bold">
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-900">
                          Eco: {a.ecologicalScore}/100
                        </span>
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-900">
                          Impact: {a.communityImpactScore}/100
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      {a.feasibilitySummary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Comments Section */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-emerald-800" />
              <h2 className="text-lg font-bold text-slate-950">
                Community Discussion ({proposal.comments.length})
              </h2>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!commentText.trim()) return
                addProposalComment(proposal.id, commentText)
                setCommentText('')
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={`Add your suggestion as ${currentUser.name}...`}
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-800"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Post Comment
              </button>
            </form>

            <div className="mt-5 space-y-3">
              {proposal.comments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Be the first to share design feedback on this proposal!
                </p>
              ) : (
                proposal.comments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className="rounded-2xl border border-slate-100 bg-[#F8FAF7] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-950">
                          {cmt.authorName}
                        </span>
                        <RoleBadge role={cmt.authorRole} label={cmt.authorBadge} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyingToId(cmt.id)}
                        className="text-[11px] font-bold text-emerald-800 hover:underline"
                      >
                        Reply
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {cmt.content}
                    </p>

                    {cmt.replies.length > 0 && (
                      <div className="mt-3 space-y-2 border-l-2 border-emerald-300 pl-3">
                        {cmt.replies.map((rep) => (
                          <div key={rep.id} className="text-xs">
                            <span className="font-bold text-slate-900">
                              {rep.authorName}
                            </span>{' '}
                            <span className="text-[10px] text-emerald-800">
                              ({rep.authorBadge})
                            </span>
                            <p className="mt-0.5 text-slate-600">{rep.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {replyingToId === cmt.id && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          if (!replyText.trim()) return
                          addProposalComment(proposal.id, replyText, cmt.id)
                          setReplyText('')
                          setReplyingToId(null)
                        }}
                        className="mt-2.5 flex gap-2"
                      >
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write reply..."
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Reply
                        </button>
                      </form>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Simplified Citizen + NGO Progress Sidebar */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-950">
                Project Progress
              </h2>
              {state.isAuthenticated && state.currentRole === 'ngo' && (
                <Link
                  to="/ngo"
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  Update in NGO Portal →
                </Link>
              )}
            </div>

            {/* Clean 5-step Citizen + NGO progress bar */}
            <div className="mt-4 grid grid-cols-5 gap-1.5">
              {PROGRESS_STEPS.map((st, idx) => {
                const reached = idx <= currentStepIndex
                return (
                  <div key={st.key} className="space-y-1">
                    <div
                      title={st.label}
                      className={`h-2 rounded-full ${
                        reached ? 'bg-emerald-700' : 'bg-slate-200'
                      }`}
                    />
                    <p
                      className={`text-center text-[10px] font-bold ${
                        reached ? 'text-emerald-900' : 'text-slate-400'
                      }`}
                    >
                      {st.label}
                    </p>
                  </div>
                )
              })}
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-600">
              Current Status:{' '}
              <span className="text-emerald-900">{currentStepKey}</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
