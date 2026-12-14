import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  Flag,
  Heart,
  HeartHandshake,
  MapPin,
  MessageCircle,
  MessageSquare,
  PlusCircle,
  Search,
  Share2,
  Star,
  User,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { NGOBackedBadge, RoleBadge } from '../components/DemoBadge'
import { useCivic } from '../context/CivicContext'
import { PLACE_CATEGORIES } from '../data/bengaluruDemoData'
import type { FeedPost, PlaceCategory } from '../types/civic'

type SortMode = 'latest' | 'most_liked' | 'most_starred' | 'trending'

const FEED_RETURN_KEY = 'nammacity_feed_return_v1'

interface FeedReturnState {
  postId: string
  scrollY: number
  categoryFilter: 'All' | PlaceCategory
  ngoBackedOnly: boolean
  sortMode: SortMode
  searchQuery: string
}

function readFeedReturnState(): FeedReturnState | null {
  try {
    const raw = sessionStorage.getItem(FEED_RETURN_KEY)
    return raw ? (JSON.parse(raw) as FeedReturnState) : null
  } catch {
    return null
  }
}

export function CivicFeedPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const navigationType = useNavigationType()
  const shouldRestoreFeed =
    navigationType === 'POP' ||
    Boolean((location.state as { restoreFeedPosition?: boolean } | null)?.restoreFeedPosition)
  const [savedReturn] = useState<FeedReturnState | null>(() =>
    shouldRestoreFeed ? readFeedReturnState() : null,
  )

  const {
    state,
    currentUser,
    toggleFeedLike,
    toggleFeedStar,
    toggleFeedBookmark,
    addFeedComment,
    reportFeedPost,
    openOrCreateDirectThread,
    showToast,
  } = useCivic()

  const [categoryFilter, setCategoryFilter] = useState<'All' | PlaceCategory>(
    () => savedReturn?.categoryFilter ?? 'All',
  )
  const [ngoBackedOnly, setNgoBackedOnly] = useState(
    () => savedReturn?.ngoBackedOnly ?? false,
  )
  const [sortMode, setSortMode] = useState<SortMode>(
    () => savedReturn?.sortMode ?? 'trending',
  )
  const [searchQuery, setSearchQuery] = useState(
    () => savedReturn?.searchQuery ?? '',
  )

  useEffect(() => {
    if (!shouldRestoreFeed || !savedReturn) return
    const raf = window.requestAnimationFrame(() => {
      if (typeof savedReturn.scrollY === 'number' && savedReturn.scrollY > 0) {
        window.scrollTo({ top: savedReturn.scrollY, behavior: 'auto' })
      } else if (savedReturn.postId) {
        document
          .getElementById(`feed-post-${savedReturn.postId}`)
          ?.scrollIntoView({ block: 'center', behavior: 'auto' })
      }
      try {
        sessionStorage.removeItem(FEED_RETURN_KEY)
      } catch {
        // Ignore sessionStorage cleanup issues
      }
    })
    return () => window.cancelAnimationFrame(raf)
  }, [shouldRestoreFeed, savedReturn])

  const saveFeedPosition = (postId: string) => {
    try {
      const payload: FeedReturnState = {
        postId,
        scrollY: window.scrollY,
        categoryFilter,
        ngoBackedOnly,
        sortMode,
        searchQuery,
      }
      sessionStorage.setItem(FEED_RETURN_KEY, JSON.stringify(payload))
    } catch {
      // Ignore sessionStorage write issues
    }
  }

  // Expanded Comments, Reply Inputs, Profile Card, and Report Modal
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({
    'feed-1': true,
  })
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({})
  const [replyTarget, setReplyTarget] = useState<{ postId: string; commentId: string } | null>(null)
  const [replyText, setReplyText] = useState('')
  const [profileCardPost, setProfileCardPost] = useState<FeedPost | null>(null)
  const [reportingPostId, setReportingPostId] = useState<string | null>(null)
  const [reportReason, setReportReason] = useState('Duplicate or inaccurate ward location')

  const handleShare = (post: FeedPost) => {
    const shareUrl = post.proposalId
      ? `${window.location.origin}/proposals/${post.proposalId}`
      : `${window.location.origin}/feed`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {})
    }
    showToast('Share link copied to clipboard!')
  }

  const ngoBackedIds = useMemo(
    () =>
      new Set(
        state.proposals.filter((p) => p.ngoSupported).map((p) => p.id),
      ),
    [state.proposals],
  )

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = state.feedPosts.filter((post) => {
      if (categoryFilter !== 'All' && post.category !== categoryFilter) return false
      if (ngoBackedOnly && (!post.proposalId || !ngoBackedIds.has(post.proposalId))) {
        return false
      }
      if (
        q &&
        !`${post.title} ${post.content} ${post.locationName} ${post.ward} ${post.authorName}`
          .toLowerCase()
          .includes(q)
      ) {
        return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortMode === 'latest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
      if (sortMode === 'most_liked') return b.likes - a.likes
      if (sortMode === 'most_starred') return b.stars - a.stars
      // trending score
      const scoreA = a.likes + a.stars * 2 + a.comments.length * 3
      const scoreB = b.likes + b.stars * 2 + b.comments.length * 3
      return scoreB - scoreA
    })
  }, [state.feedPosts, categoryFilter, ngoBackedOnly, ngoBackedIds, sortMode, searchQuery])

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Creative Garden-City Header */}
      <div className="namma-hero-banner relative overflow-hidden rounded-3xl p-6 text-white shadow-xl sm:p-8">
        <div className="civic-grid-bg pointer-events-none absolute inset-0 opacity-25" />
        {/* Stylized Urban Canopy & Heritage Skyline Silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 160"
          className="pointer-events-none absolute right-0 bottom-0 h-36 w-auto text-emerald-200/15 sm:h-44"
          fill="currentColor"
        >
          <circle cx="470" cy="48" r="24" className="text-amber-300/20" />
          <path d="M40 160v-44h28v44H40zm44 0V88h34v72H84zm52 0v-58h42v58h-42zm58 0V96c0-18 16-30 34-30s34 12 34 30v64h-68zm84 0V64h38v96h-38zm54 0v-48h32v48h-32zm48 0V80h46v80h-46zm62 0v-68h30v68h-30zm46 0c-14-12-20-28-14-44 6-14 22-22 36-18 14-8 32-2 38 12 8 18 0 36-16 50h-44z" />
        </svg>
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-amber-200 backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              <span>ನಮ್ಮcity Community</span>
            </div>
            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
              CivicFeed — Community Co-Design Stream
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-emerald-100/90">
              Explore neighborhood ideas across the city, cast Priority Stars to elevate urgency, and collaborate with citizens and Partner NGOs.
            </p>
          </div>

          {state.currentRole === 'ngo' ? (
            <Link
              to="/ngo"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-xs font-bold text-slate-950 shadow-md transition hover:-translate-y-0.5 hover:bg-amber-300"
            >
              <HeartHandshake className="h-4 w-4" />
              Open NGO Portal
            </Link>
          ) : (
            <Link
              to="/create"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-xs font-bold text-slate-950 shadow-md transition hover:-translate-y-0.5 hover:bg-amber-300"
            >
              <PlusCircle className="h-4 w-4" />
              Create Proposal
            </Link>
          )}
        </div>
      </div>

      {/* Feed Stream */}
      <div className="mt-6 space-y-5">
          {/* Search, Sort & Horizontal Category Filters */}
          <div className="space-y-3 rounded-2xl border border-emerald-950/10 bg-white/90 p-3.5 shadow-xs backdrop-blur-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search posts, wards, streets, or contributors..."
                  className="w-full rounded-xl bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['trending', 'Trending'],
                    ['latest', 'Latest'],
                    ['most_liked', 'Most Liked'],
                    ['most_starred', 'Most Starred'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSortMode(key)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      sortMode === key
                        ? 'bg-slate-900 text-amber-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
              {(['All', ...PLACE_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    categoryFilter === cat
                      ? 'bg-emerald-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  {cat}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setNgoBackedOnly((v) => !v)}
                className={`ml-auto inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  ngoBackedOnly
                    ? 'bg-teal-900 text-amber-300'
                    : 'bg-teal-50 text-teal-900 hover:bg-teal-100'
                }`}
              >
                <HeartHandshake className="h-3.5 w-3.5" />
                NGO Backed Only
              </button>
            </div>
          </div>

          {/* Feed Cards */}
          {filteredPosts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No feed posts match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('All')
                  setNgoBackedOnly(false)
                  setSearchQuery('')
                }}
                className="mt-3 text-xs font-bold text-emerald-800 hover:underline"
              >
                Reset Feed Filters
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredPosts.map((post) => {
                const isCommentsOpen = !!expandedComments[post.id]
                const totalComments =
                  post.comments.length +
                  post.comments.reduce((acc, c) => acc + c.replies.length, 0)

                return (
                  <article
                    key={post.id}
                    id={`feed-post-${post.id}`}
                    className="rounded-3xl border border-emerald-950/10 bg-white/95 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-700/25 hover:shadow-lg sm:p-6"
                  >
                    {/* Author Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setProfileCardPost(post)}
                        className="flex items-center gap-3 text-left group"
                      >
                        {(() => {
                          const authorAcc = state.accounts.find(
                            (a) => a.id === post.authorId,
                          )
                          return authorAcc?.avatarUrl ? (
                            <img
                              src={authorAcc.avatarUrl}
                              alt={post.authorName}
                              className="h-10 w-10 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900 text-xs font-bold text-white">
                              {post.authorName
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)}
                            </div>
                          )
                        })()}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-950 group-hover:text-emerald-800 group-hover:underline">
                              {post.authorName}
                            </span>
                            <RoleBadge role={post.authorRole} label={post.authorBadge} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {post.authorWard} ·{' '}
                            {new Date(post.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}
                          </p>
                        </div>
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        {post.proposalId && ngoBackedIds.has(post.proposalId) && (
                          <NGOBackedBadge />
                        )}
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-900">
                          {post.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReportingPostId(post.id)}
                          title="Report post"
                          className={`rounded-lg p-1.5 text-xs transition ${
                            post.reportedByMe
                              ? 'bg-amber-100 text-amber-800'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                          }`}
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="mt-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>
                          {post.locationName} ({post.ward})
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-bold text-slate-950">
                        {post.title}
                      </h3>
                      {(() => {
                        const parts = post.content.split(/\s*(?:—\s*)?Proposed idea:\s*/i)
                        if (parts.length > 1) {
                          const [problemPart, ...ideaParts] = parts
                          return (
                            <div className="mt-2 space-y-1.5 text-sm leading-relaxed text-slate-700">
                              <p className="whitespace-pre-line">{problemPart.trim()}</p>
                              <p className="whitespace-pre-line">
                                <span className="font-semibold text-emerald-900">
                                  Proposed idea:{' '}
                                </span>
                                {ideaParts.join('Proposed idea: ').trim()}
                              </p>
                            </div>
                          )
                        }
                        return (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                            {post.content}
                          </p>
                        )
                      })()}

                      {(() => {
                        const linkedProposal = post.proposalId
                          ? state.proposals.find((p) => p.id === post.proposalId)
                          : undefined
                        const suggestedPhoto =
                          linkedProposal?.afterImages?.[0] || linkedProposal?.afterImage
                        const originalPhoto =
                          linkedProposal?.beforeImages?.[0] ||
                          linkedProposal?.beforeImage ||
                          post.image

                        if (suggestedPhoto && originalPhoto && suggestedPhoto !== originalPhoto) {
                          return (
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-slate-100">
                                <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-emerald-900/90 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-xs">
                                  Suggested Photo
                                </span>
                                <img
                                  src={suggestedPhoto}
                                  alt={`${post.title} — Suggested`}
                                  className="h-64 w-full object-cover"
                                />
                              </div>
                              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                                <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-xs">
                                  Original Photo
                                </span>
                                <img
                                  src={originalPhoto}
                                  alt={`${post.title} — Original`}
                                  className="h-64 w-full object-cover"
                                />
                              </div>
                            </div>
                          )
                        }

                        const singlePhoto = suggestedPhoto || originalPhoto
                        if (!singlePhoto) return null
                        return (
                          <div className="relative mt-4 overflow-hidden rounded-2xl border border-slate-100">
                            {linkedProposal && (
                              <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-xs">
                                {suggestedPhoto ? 'Suggested Photo' : 'Original Photo'}
                              </span>
                            )}
                            <img
                              src={singlePhoto}
                              alt={post.title}
                              className="max-h-80 w-full object-cover"
                            />
                          </div>
                        )
                      })()}

                      {post.reportedByMe && (
                        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                          Flagged for review: {post.reportReason}
                        </div>
                      )}
                    </div>

                    {/* Action Bar */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleFeedLike(post.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            post.likedByMe
                              ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Heart
                            className={`h-4 w-4 ${post.likedByMe ? 'fill-rose-600' : ''}`}
                          />
                          {post.likes}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleFeedStar(post.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            post.starredByMe
                              ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${post.starredByMe ? 'fill-amber-500 text-amber-600' : ''}`}
                          />
                          Priority ({post.stars})
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedComments((prev) => ({
                              ...prev,
                              [post.id]: !prev[post.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <MessageCircle className="h-4 w-4" />
                          {totalComments} Comments
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleFeedBookmark(post.id)}
                          aria-label="Bookmark post"
                          className={`rounded-xl p-2 transition ${
                            post.bookmarkedByMe
                              ? 'bg-emerald-900 text-amber-300'
                              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Bookmark
                            className={`h-4 w-4 ${post.bookmarkedByMe ? 'fill-amber-300' : ''}`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShare(post)}
                          aria-label="Share post"
                          className="rounded-xl bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>

                        {post.proposalId && (
                          <Link
                            to={`/proposals/${post.proposalId}`}
                            onClick={() => saveFeedPosition(post.id)}
                            className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                          >
                            View Proposal →
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Comments & Replies */}
                    {isCommentsOpen && (
                      <div className="mt-4 space-y-3 rounded-2xl bg-[#F8FAF7] p-4">
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            const text = commentInputs[post.id] || ''
                            if (!text.trim()) return
                            addFeedComment(post.id, text)
                            setCommentInputs((prev) => ({ ...prev, [post.id]: '' }))
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={commentInputs[post.id] || ''}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder={`Comment as ${currentUser.name}...`}
                            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            Post
                          </button>
                        </form>

                        {post.comments.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No comments yet. Start the discussion!
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {post.comments.map((cmt) => (
                              <div
                                key={cmt.id}
                                className="rounded-xl border border-slate-200/80 bg-white p-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-900">
                                      {cmt.authorName}
                                    </span>
                                    <RoleBadge
                                      role={cmt.authorRole}
                                      label={cmt.authorBadge}
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReplyTarget({ postId: post.id, commentId: cmt.id })
                                    }
                                    className="text-[11px] font-bold text-emerald-800 hover:underline"
                                  >
                                    Reply
                                  </button>
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                                  {cmt.content}
                                </p>

                                {/* Replies */}
                                {cmt.replies.length > 0 && (
                                  <div className="mt-2.5 space-y-2 border-l-2 border-emerald-200 pl-3">
                                    {cmt.replies.map((rep) => (
                                      <div key={rep.id} className="text-xs">
                                        <span className="font-bold text-slate-900">
                                          {rep.authorName}
                                        </span>{' '}
                                        <span className="text-[10px] font-medium text-emerald-800">
                                          ({rep.authorBadge})
                                        </span>
                                        <p className="mt-0.5 text-slate-600">{rep.content}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {replyTarget?.postId === post.id &&
                                  replyTarget.commentId === cmt.id && (
                                    <form
                                      onSubmit={(e) => {
                                        e.preventDefault()
                                        if (!replyText.trim()) return
                                        addFeedComment(post.id, replyText, cmt.id)
                                        setReplyText('')
                                        setReplyTarget(null)
                                      }}
                                      className="mt-2 flex gap-2"
                                    >
                                      <input
                                        type="text"
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder="Write a reply..."
                                        className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-700"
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
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
      </div>

      {/* User Profile Card Modal */}
      <AnimatePresence>
        {profileCardPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
            onClick={() => setProfileCardPost(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  {(() => {
                    const authorAcc = state.accounts.find(
                      (a) => a.id === profileCardPost.authorId,
                    )
                    return authorAcc?.avatarUrl ? (
                      <img
                        src={authorAcc.avatarUrl}
                        alt={profileCardPost.authorName}
                        className="h-12 w-12 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-900 text-sm font-bold text-white">
                        {profileCardPost.authorName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                    )
                  })()}
                  <div>
                    <h3 className="text-lg font-bold text-slate-950">
                      {profileCardPost.authorName}
                    </h3>
                    <p className="text-xs text-slate-500">{profileCardPost.authorWard}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileCardPost(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4">
                <RoleBadge
                  role={profileCardPost.authorRole}
                  label={profileCardPost.authorBadge}
                />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {profileCardPost.authorBio || 'Active ನಮ್ಮcity community contributor.'}
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const targetId = profileCardPost.authorId
                    setProfileCardPost(null)
                    navigate(
                      targetId === currentUser.id ? '/profile' : `/profile/${targetId}`,
                    )
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <User className="h-4 w-4" />
                  View Profile
                </button>
                {profileCardPost.authorId !== currentUser.id && (
                  <button
                    type="button"
                    onClick={() => {
                      const tid = openOrCreateDirectThread(
                        profileCardPost.authorId,
                        profileCardPost.proposalId,
                      )
                      setProfileCardPost(null)
                      navigate(tid ? `/messages?thread=${tid}` : '/messages')
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Message
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Post Modal */}
      <AnimatePresence>
        {reportingPostId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
            onClick={() => setReportingPostId(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            >
              <h3 className="text-lg font-bold text-slate-950">
                Report Post
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Select a reason to flag this post for community moderation review.
              </p>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="mt-4 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                <option>Duplicate or inaccurate ward location</option>
                <option>Spam or commercial advertisement</option>
                <option>Needs clearer before-condition photo evidence</option>
                <option>Abusive or off-topic content</option>
              </select>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportingPostId(null)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    reportFeedPost(reportingPostId, reportReason)
                    setReportingPostId(null)
                  }}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Submit Report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
