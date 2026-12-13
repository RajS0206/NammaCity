import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  Camera,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquare,
  Repeat2,
  Send,
  Share2,
  SquarePlus,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AddPostComposer } from '../components/AddPostComposer'
import { RoleBadge } from '../components/DemoBadge'
import { useCivic } from '../context/CivicContext'
import type { SocialPost } from '../types/civic'

function formatPostDate(iso: string, nowMs: number): string {
  const diffMs = nowMs - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

function toHandle(name: string): string {
  return `@${name.toLowerCase().replace(/[^a-z0-9]/g, '')}`
}

export function PostsPage() {
  const navigate = useNavigate()
  const {
    state,
    currentUser,
    toggleSocialLike,
    toggleSocialRepost,
    toggleSocialBookmark,
    addSocialComment,
    deleteSocialPost,
    openOrCreateDirectThread,
    showToast,
  } = useCivic()

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'add' ? 'add' : 'posts'

  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({})
  const [heartBurstPostId, setHeartBurstPostId] = useState<string | null>(null)
  const [selectedAuthorPost, setSelectedAuthorPost] = useState<SocialPost | null>(null)
  const [nowMs] = useState(() => Date.now())

  const posts = state.socialPosts ?? []

  const handleDoubleTapLike = (post: SocialPost) => {
    if (!post.likedByMe) {
      toggleSocialLike(post.id)
    }
    setHeartBurstPostId(post.id)
    window.setTimeout(() => {
      setHeartBurstPostId((prev) => (prev === post.id ? null : prev))
    }, 650)
  }

  const handleShareLink = (post: SocialPost) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/posts#${post.id}`).catch(() => {})
    }
    showToast('Post link copied!')
  }

  const handleSubmitComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault()
    const draft = (commentDrafts[postId] ?? '').trim()
    if (!draft) return
    if (!state.isAuthenticated) {
      showToast('Sign in to comment on posts.', 'amber')
      return
    }
    addSocialComment(postId, draft)
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }))
    setExpandedComments((prev) => ({ ...prev, [postId]: true }))
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-7 sm:px-6">
      {/* Posts Section Navigation Bar (Posts | Add Post) */}
      <nav className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'posts'
              ? 'bg-emerald-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
          }`}
        >
          <Camera className="h-4 w-4" />
          Posts
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'add' })}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'add'
              ? 'bg-emerald-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
          }`}
        >
          <SquarePlus className="h-4 w-4" />
          Add Post
        </button>
      </nav>

      {activeTab === 'add' ? (
        <AddPostComposer onPublished={() => setSearchParams({})} />
      ) : posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-slate-700">No posts yet.</p>
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'add' })}
            className="mt-3 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            Add First Post
          </button>
        </div>
      ) : (
        posts.map((post) => {
          const isOwnPost = state.isAuthenticated && post.authorId === currentUser.id
          const showAllComments = !!expandedComments[post.id]
          const visibleComments = showAllComments
            ? post.comments
            : post.comments.slice(0, 2)

          /* X (Twitter) Style Message Post */
          if (post.mediaType === 'message') {
            return (
              <article
                id={post.id}
                key={post.id}
                className="rounded-3xl border border-emerald-950/10 bg-white/95 p-4 shadow-xs transition-all duration-200 hover:border-emerald-700/25 hover:shadow-md sm:p-5"
              >
                <div className="flex gap-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedAuthorPost(post)}
                    className="shrink-0 self-start"
                    aria-label={`View ${post.authorName} profile options`}
                  >
                    {(() => {
                      const authorAcc = state.accounts.find((a) => a.id === post.authorId)
                      return authorAcc?.avatarUrl ? (
                        <img
                          src={authorAcc.avatarUrl}
                          alt={post.authorName}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${post.authorAccentBg}`}
                        >
                          {post.authorInitials}
                        </div>
                      )
                    })()}
                  </button>

                  <div className="min-w-0 flex-1">
                    {/* X Header Line */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <button
                          type="button"
                          onClick={() => setSelectedAuthorPost(post)}
                          className="text-sm font-bold text-slate-950 hover:text-emerald-800 hover:underline"
                        >
                          {post.authorName}
                        </button>
                        <RoleBadge role={post.authorRole} />
                        <span className="text-xs text-slate-500">
                          {toHandle(post.authorName)} · {formatPostDate(post.createdAt, nowMs)}
                        </span>
                      </div>

                      {isOwnPost && (
                        <button
                          type="button"
                          onClick={() => deleteSocialPost(post.id)}
                          title="Delete post"
                          aria-label="Delete post"
                          className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* X Message Text */}
                    <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-900">
                      {post.caption}
                    </p>

                    {/* Tags & Location */}
                    {(post.tags.length > 0 || post.location) && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="font-semibold text-emerald-700"
                          >
                            #{tag.replace(/^#/, '')}
                          </span>
                        ))}
                        {post.location && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <MapPin className="h-3 w-3 text-amber-600" />
                            {post.location}
                          </span>
                        )}
                      </div>
                    )}

                    {/* X Action Bar: Reply | Repost | Like | Bookmark & Share */}
                    <div className="mt-3 flex items-center justify-between pt-1 text-slate-500">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedComments((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold transition hover:bg-sky-50 hover:text-sky-700"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>{post.comments.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSocialRepost(post.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold transition ${
                          post.repostedByMe
                            ? 'text-emerald-700'
                            : 'hover:bg-emerald-50 hover:text-emerald-700'
                        }`}
                      >
                        <Repeat2 className="h-4 w-4" />
                        <span>{post.reposts ?? 0}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSocialLike(post.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold transition ${
                          post.likedByMe
                            ? 'text-rose-600'
                            : 'hover:bg-rose-50 hover:text-rose-600'
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${post.likedByMe ? 'fill-rose-600' : ''}`}
                        />
                        <span>{post.likes}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleSocialBookmark(post.id)}
                          aria-label="Save post"
                          className={`rounded-full p-1.5 transition ${
                            post.bookmarkedByMe
                              ? 'text-emerald-800'
                              : 'hover:bg-slate-100 hover:text-slate-800'
                          }`}
                        >
                          <Bookmark
                            className={`h-4 w-4 ${post.bookmarkedByMe ? 'fill-emerald-800' : ''}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareLink(post)}
                          aria-label="Share post"
                          className="rounded-full p-1.5 transition hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Replies */}
                    {(post.comments.length > 0 || showAllComments) && (
                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        {post.comments.length > 2 && !showAllComments && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedComments((prev) => ({
                                ...prev,
                                [post.id]: true,
                              }))
                            }
                            className="text-xs font-semibold text-emerald-800 hover:underline"
                          >
                            Show all {post.comments.length} replies
                          </button>
                        )}
                        {visibleComments.map((c) => (
                          <p key={c.id} className="text-xs text-slate-700">
                            <span className="mr-1.5 font-bold text-slate-950">
                              {c.authorName}
                            </span>
                            {c.content}
                          </p>
                        ))}
                        <form
                          onSubmit={(e) => handleSubmitComment(post.id, e)}
                          className="flex items-center gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={commentDrafts[post.id] ?? ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder="Post your reply..."
                            className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-800 focus:bg-white"
                          />
                          <button
                            type="submit"
                            disabled={!(commentDrafts[post.id] ?? '').trim()}
                            className="rounded-full bg-slate-950 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-900 disabled:opacity-35"
                          >
                            Reply
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          }

          /* Instagram-Style Photo / Video Post */
          return (
            <article
              id={post.id}
              key={post.id}
              className="overflow-hidden rounded-3xl border border-emerald-950/10 bg-white/95 shadow-xs transition-all duration-200 hover:border-emerald-700/25 hover:shadow-md"
            >
              {/* Post Header */}
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => setSelectedAuthorPost(post)}
                  className="flex min-w-0 items-center gap-3 text-left group"
                >
                  {(() => {
                    const authorAcc = state.accounts.find((a) => a.id === post.authorId)
                    return authorAcc?.avatarUrl ? (
                      <img
                        src={authorAcc.avatarUrl}
                        alt={post.authorName}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${post.authorAccentBg}`}
                      >
                        {post.authorInitials}
                      </div>
                    )
                  })()}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-slate-950 group-hover:text-emerald-800 group-hover:underline">
                        {post.authorName}
                      </span>
                      <RoleBadge role={post.authorRole} label={post.authorBadge} />
                    </div>
                    <p className="truncate text-[11px] text-slate-500">
                      {post.location ? `${post.location} · ` : ''}
                      {formatPostDate(post.createdAt, nowMs)}
                    </p>
                  </div>
                </button>

                {isOwnPost && (
                  <button
                    type="button"
                    onClick={() => deleteSocialPost(post.id)}
                    title="Delete post"
                    aria-label="Delete post"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Media Body */}
              {post.mediaType === 'photo' && post.mediaUrl && (
                <div
                  onDoubleClick={() => handleDoubleTapLike(post)}
                  className="relative cursor-pointer select-none bg-slate-100"
                >
                  <img
                    src={post.mediaUrl}
                    alt={post.caption}
                    className="max-h-[520px] w-full object-cover"
                  />
                  <AnimatePresence>
                    {heartBurstPostId === post.id && (
                      <motion.div
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1.15, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      >
                        <Heart className="h-20 w-20 fill-white text-white drop-shadow-xl" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {post.mediaType === 'video' && post.mediaUrl && (
                <div className="bg-black">
                  <video
                    src={post.mediaUrl}
                    controls
                    playsInline
                    className="max-h-[520px] w-full"
                  />
                </div>
              )}

              {/* Instagram Action Row */}
              <div className="px-4 pt-3 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => toggleSocialLike(post.id)}
                      aria-label="Like post"
                      className="inline-flex items-center gap-1.5 text-slate-800 transition hover:scale-105"
                    >
                      <Heart
                        className={`h-6 w-6 ${
                          post.likedByMe
                            ? 'fill-rose-600 text-rose-600'
                            : 'text-slate-800'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedComments((prev) => ({
                          ...prev,
                          [post.id]: !prev[post.id],
                        }))
                      }
                      aria-label="Comment on post"
                      className="text-slate-800 transition hover:scale-105"
                    >
                      <MessageCircle className="h-6 w-6" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareLink(post)}
                      aria-label="Share post"
                      className="text-slate-800 transition hover:scale-105"
                    >
                      <Share2 className="h-5 w-5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSocialBookmark(post.id)}
                    aria-label="Save post"
                    className="text-slate-800 transition hover:scale-105"
                  >
                    <Bookmark
                      className={`h-6 w-6 ${
                        post.bookmarkedByMe
                          ? 'fill-slate-900 text-slate-900'
                          : 'text-slate-800'
                      }`}
                    />
                  </button>
                </div>

                {/* Likes Count */}
                <p className="mt-2.5 text-xs font-bold text-slate-950">
                  {post.likes} {post.likes === 1 ? 'like' : 'likes'}
                </p>

                {/* Caption & Hashtags */}
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                  <span className="mr-1.5 font-bold text-slate-950">
                    {post.authorName}
                  </span>
                  {post.caption}
                </p>

                {post.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-semibold text-emerald-800"
                      >
                        #{tag.replace(/^#/, '')}
                      </span>
                    ))}
                  </div>
                )}

                {/* Comments */}
                {post.comments.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {post.comments.length > 2 && !showAllComments && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedComments((prev) => ({
                            ...prev,
                            [post.id]: true,
                          }))
                        }
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                      >
                        View all {post.comments.length} comments
                      </button>
                    )}
                    {visibleComments.map((c) => (
                      <p key={c.id} className="text-xs text-slate-700">
                        <span className="mr-1.5 font-bold text-slate-950">
                          {c.authorName}
                        </span>
                        {c.content}
                      </p>
                    ))}
                  </div>
                )}

                {/* Add Comment */}
                <form
                  onSubmit={(e) => handleSubmitComment(post.id, e)}
                  className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3"
                >
                  <input
                    type="text"
                    value={commentDrafts[post.id] ?? ''}
                    onChange={(e) =>
                      setCommentDrafts((prev) => ({
                        ...prev,
                        [post.id]: e.target.value,
                      }))
                    }
                    placeholder="Add a comment..."
                    className="flex-1 text-xs text-slate-800 outline-none placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={!(commentDrafts[post.id] ?? '').trim()}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 transition hover:text-emerald-950 disabled:opacity-35"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Post
                  </button>
                </form>
              </div>
            </article>
          )
        })
      )}

      {/* Author Profile & Message Quick Modal */}
      <AnimatePresence>
        {selectedAuthorPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
            onClick={() => setSelectedAuthorPost(null)}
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
                      (a) => a.id === selectedAuthorPost.authorId,
                    )
                    return authorAcc?.avatarUrl ? (
                      <img
                        src={authorAcc.avatarUrl}
                        alt={selectedAuthorPost.authorName}
                        className="h-12 w-12 rounded-2xl object-cover"
                      />
                    ) : (
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-bold ${selectedAuthorPost.authorAccentBg}`}
                      >
                        {selectedAuthorPost.authorInitials}
                      </div>
                    )
                  })()}
                  <div>
                    <h3 className="text-lg font-bold text-slate-950">
                      {selectedAuthorPost.authorName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {selectedAuthorPost.authorWard}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAuthorPost(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4">
                <RoleBadge
                  role={selectedAuthorPost.authorRole}
                  label={selectedAuthorPost.authorBadge}
                />
              </div>

              {(() => {
                const authorAcc = state.accounts.find(
                  (a) => a.id === selectedAuthorPost.authorId,
                )
                return (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {authorAcc?.bio || 'Active ನಮ್ಮcity community contributor.'}
                  </p>
                )
              })()}

              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const targetId = selectedAuthorPost.authorId
                    setSelectedAuthorPost(null)
                    navigate(
                      targetId === currentUser.id ? '/profile' : `/profile/${targetId}`,
                    )
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <User className="h-4 w-4" />
                  View Profile
                </button>
                {selectedAuthorPost.authorId !== currentUser.id && (
                  <button
                    type="button"
                    onClick={() => {
                      const tid = openOrCreateDirectThread(selectedAuthorPost.authorId)
                      setSelectedAuthorPost(null)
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
    </div>
  )
}
