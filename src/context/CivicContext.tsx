import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { DEMO_USERS, getInitialDemoState } from '../data/bengaluruDemoData'
import {
  ensureProfileForUser,
  fetchRemoteSnapshot,
  supabaseDeleteProposal,
  supabaseDeleteSocialPost,
  supabaseInsertNotification,
  supabaseMarkAllNotificationsRead,
  supabaseMarkNotificationRead,
  supabaseSignIn,
  supabaseSignOut,
  supabaseSignUp,
  supabaseToggleArrayFlag,
  supabaseUpdateProfile,
  supabaseUpsertFeedPost,
  supabaseUpsertProposal,
  supabaseUpsertSocialPost,
  supabaseUpsertThread,
  uploadMediaToSupabase,
} from '../services/supabaseBackend'
import { isSupabaseConfigured, supabase } from '../services/supabaseClient'
import type {
  AuthAccount,
  CivicStoreState,
  CommentItem,
  DemoNotification,
  DemoUser,
  DirectMessage,
  FeedPost,
  MessageThread,
  MessageCardTheme,
  NGOAssessment,
  NGORecommendation,
  NGOWorkStatus,
  PlaceCategory,
  ProjectStage,
  Proposal,
  ProposalAddress,
  SocialMediaType,
  SocialPost,
  ThreadParticipant,
  UserRole,
} from '../types/civic'

const STORAGE_KEY = 'civictransform_demo_store_v1'

interface ToastState {
  id: number
  message: string
  tone: 'emerald' | 'amber' | 'navy'
}

interface CreateProposalInput {
  title: string
  problemDescription: string
  suggestedImprovements: string
  expectedBenefit?: string
  category?: PlaceCategory
  placeId?: string
  locationName: string
  ward: string
  address?: ProposalAddress
  beforeImage: string
  beforeImages?: string[]
  afterImage?: string
  afterImages?: string[]
  aiConceptNote?: string
  tags?: string[]
}

interface CreateFeedPostInput {
  title: string
  content: string
  category: PlaceCategory
  locationName: string
  ward: string
  image?: string
  tags?: string[]
}

interface CreateSocialPostInput {
  mediaType: SocialMediaType
  caption: string
  mediaUrl?: string
  messageTheme?: MessageCardTheme
  location?: string
  tags?: string[]
}

interface SignUpInput {
  role: UserRole
  name: string
  email: string
  password: string
  ward: string
  organization?: string
  bio?: string
}

interface UpdateProfileInput {
  name: string
  ward: string
  organization: string
  bio: string
  avatarUrl?: string
}

interface UpdateProposalInput {
  title: string
  problemDescription: string
  suggestedImprovements: string
  locationName: string
  ward: string
  address?: ProposalAddress
  afterImage?: string
}

type AuthResult =
  | { ok: true; role: UserRole; message?: string }
  | { ok: false; error: string }

interface CivicContextValue {
  state: CivicStoreState
  currentUser: DemoUser
  isSupabaseConnected: boolean
  myNotifications: DemoNotification[]
  myMessageThreads: MessageThread[]
  toast: ToastState | null
  unreadNotificationsCount: number
  unreadMessagesCount: number
  showToast: (message: string, tone?: 'emerald' | 'amber' | 'navy') => void
  signIn: (email: string, password: string, expectedRole?: UserRole) => Promise<AuthResult>
  signUp: (input: SignUpInput) => Promise<AuthResult>
  signOut: () => void
  updateProfile: (input: UpdateProfileInput) => void
  createProposal: (input: CreateProposalInput) => string
  updateOwnProposal: (proposalId: string, input: UpdateProposalInput) => void
  deleteOwnProposal: (proposalId: string) => void
  toggleProposalLike: (proposalId: string) => void
  toggleProposalStar: (proposalId: string) => void
  toggleProposalBookmark: (proposalId: string) => void
  addProposalComment: (
    proposalId: string,
    content: string,
    parentCommentId?: string,
  ) => void
  createFeedPost: (input: CreateFeedPostInput) => string
  toggleFeedLike: (postId: string) => void
  toggleFeedStar: (postId: string) => void
  toggleFeedBookmark: (postId: string) => void
  addFeedComment: (
    postId: string,
    content: string,
    parentCommentId?: string,
  ) => void
  reportFeedPost: (postId: string, reason: string) => void
  advanceProposalStage: (
    proposalId: string,
    targetStage: ProjectStage,
    note: string,
  ) => void
  toggleNgoSupport: (proposalId: string) => void
  takeProposal: (proposalId: string) => void
  updateNgoWork: (
    proposalId: string,
    workStatus: NGOWorkStatus,
    progressNote: string,
    targetDate?: string,
  ) => void
  releaseProposal: (proposalId: string) => void
  submitNgoAssessment: (
    proposalId: string,
    ecologicalScore: number,
    communityImpactScore: number,
    feasibilitySummary: string,
    recommendation?: NGORecommendation,
  ) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  sendDirectMessage: (threadId: string, text: string) => void
  markThreadRead: (threadId: string) => void
  openOrCreateDirectThread: (targetUserId: string, proposalId?: string) => string
  openOrCreateProposalThread: (proposalId: string) => string
  createSocialPost: (input: CreateSocialPostInput) => string
  toggleSocialLike: (postId: string) => void
  toggleSocialRepost: (postId: string) => void
  toggleSocialBookmark: (postId: string) => void
  addSocialComment: (postId: string, content: string) => void
  deleteSocialPost: (postId: string) => void
}

const CivicContext = createContext<CivicContextValue | null>(null)

function toParticipant(user: DemoUser): ThreadParticipant {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    organization: user.organization,
    avatarInitials: user.avatarInitials,
    accentBg: user.accentBg,
  }
}

function mergeThreadsByParticipants(threads: MessageThread[]): MessageThread[] {
  const byPair = new Map<string, MessageThread>()
  for (const t of threads) {
    const ids = t.participantIds ?? []
    const key = ids.length > 0 ? [...ids].sort().join('::') : t.id
    const existing = byPair.get(key)
    if (!existing) {
      byPair.set(key, t)
      continue
    }
    const seenMsgIds = new Set(existing.messages.map((m) => m.id))
    const mergedMessages = [
      ...existing.messages,
      ...t.messages.filter((m) => !seenMsgIds.has(m.id)),
    ].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    )
    const mergedUnread: Record<string, number> = { ...(existing.unreadByUser ?? {}) }
    for (const [uid, cnt] of Object.entries(t.unreadByUser ?? {})) {
      mergedUnread[uid] = Math.max(mergedUnread[uid] ?? 0, cnt)
    }
    byPair.set(key, {
      ...existing,
      unreadByUser: mergedUnread,
      messages: mergedMessages,
    })
  }
  return Array.from(byPair.values())
}

function isNotificationForUser(
  notif: DemoNotification,
  userId: string,
  role: UserRole,
): boolean {
  if (notif.recipientUserId) return notif.recipientUserId === userId
  if (notif.recipientRole) return notif.recipientRole === role
  return false
}

function resolveActiveUser(state: CivicStoreState): DemoUser {
  return (
    state.accounts.find((a) => a.id === state.activeUserId) ??
    DEMO_USERS[state.currentRole]
  )
}

function loadInitialState(): CivicStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return getInitialDemoState()
    const parsed = JSON.parse(raw) as Partial<CivicStoreState>
    const fallback = getInitialDemoState()
    const accounts =
      Array.isArray(parsed.accounts) && parsed.accounts.length > 0
        ? [
            ...parsed.accounts,
            ...fallback.accounts.filter(
              (fa) => !parsed.accounts!.some((ea) => ea.id === fa.id),
            ),
          ]
        : fallback.accounts
    const currentRole: UserRole =
      parsed.currentRole === 'citizen' || parsed.currentRole === 'ngo'
        ? parsed.currentRole
        : fallback.currentRole
    const activeAccount =
      accounts.find((a) => a.id === parsed.activeUserId) ??
      accounts.find((a) => a.role === currentRole) ??
      accounts[0]
    const savedSocial = Array.isArray(parsed.socialPosts) ? parsed.socialPosts : null
    return {
      isAuthenticated: Boolean(parsed.isAuthenticated),
      activeUserId: activeAccount.id,
      currentRole: activeAccount.role,
      accounts,
      proposals: Array.isArray(parsed.proposals)
        ? parsed.proposals.map((p) => {
            const seed = fallback.proposals.find((fp) => fp.id === p.id)
            const mergedAddress = p.address
              ? {
                  ...p.address,
                  latitude: p.address.latitude ?? seed?.address?.latitude,
                  longitude: p.address.longitude ?? seed?.address?.longitude,
                }
              : seed?.address
            if (p.ngoWorkStatus) {
              return { ...p, address: mergedAddress }
            }
            return seed
              ? {
                  ...p,
                  address: mergedAddress,
                  assignedNgoId: seed.assignedNgoId,
                  assignedNgoName: seed.assignedNgoName,
                  assignedNgoLead: seed.assignedNgoLead,
                  ngoWorkStatus: seed.ngoWorkStatus,
                  ngoProgressNote: seed.ngoProgressNote,
                  ngoTargetDate: seed.ngoTargetDate,
                  ngoSupported: seed.ngoSupported,
                }
              : { ...p, address: mergedAddress, ngoWorkStatus: 'Open' as const }
          })
        : fallback.proposals,
      feedPosts: Array.isArray(parsed.feedPosts) ? parsed.feedPosts : fallback.feedPosts,
      socialPosts: savedSocial
        ? savedSocial.length <= 3 && !savedSocial.some((p) => p.id === 'social-4')
          ? [
              ...savedSocial,
              ...fallback.socialPosts.filter(
                (fp) => !savedSocial.some((ep) => ep.id === fp.id),
              ),
            ]
          : savedSocial
        : fallback.socialPosts,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications.some((n) => Boolean(n.recipientUserId || n.recipientRole))
          ? parsed.notifications.filter(
              (n) => n.type === 'like' || n.type === 'star' || n.type === 'ngo',
            )
          : fallback.notifications
        : fallback.notifications,
      messageThreads: Array.isArray(parsed.messageThreads)
        ? parsed.messageThreads.some((t) => Array.isArray(t.participantIds) && t.participantIds.length > 0)
          ? mergeThreadsByParticipants(parsed.messageThreads)
          : fallback.messageThreads
        : fallback.messageThreads,
    }
  } catch {
    return getInitialDemoState()
  }
}

function appendComment(
  comments: CommentItem[],
  user: DemoUser,
  content: string,
  parentCommentId?: string,
): CommentItem[] {
  const now = new Date().toISOString()
  if (!parentCommentId) {
    const newComment: CommentItem = {
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.role,
      authorBadge: user.verifiedLabel,
      content,
      createdAt: now,
      replies: [],
    }
    return [newComment, ...comments]
  }
  return comments.map((comment) => {
    if (comment.id !== parentCommentId) return comment
    return {
      ...comment,
      replies: [
        ...comment.replies,
        {
          id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          authorId: user.id,
          authorName: user.name,
          authorRole: user.role,
          authorBadge: user.verifiedLabel,
          content,
          createdAt: now,
        },
      ],
    }
  })
}

export function CivicProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CivicStoreState>(loadInitialState)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota warnings on oversized user-uploaded photos
    }
  }, [state])

  // Hydrate Auth & Postgres snapshot when Supabase is configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let active = true
    const syncRemote = async (userId: string, sessionUser?: import('@supabase/supabase-js').User) => {
      if (sessionUser) {
        await ensureProfileForUser(sessionUser)
      }
      const snap = await fetchRemoteSnapshot(userId)
      if (!active || !snap) return
      setState((prev) => {
        const accounts =
          snap.accounts.length > 0 ? snap.accounts : prev.accounts
        const me = accounts.find((a) => a.id === userId)
        return {
          ...prev,
          isAuthenticated: Boolean(userId && me),
          activeUserId: me?.id ?? prev.activeUserId,
          currentRole: me?.role ?? prev.currentRole,
          accounts,
          proposals: snap.proposals.length > 0 ? snap.proposals : prev.proposals,
          feedPosts: snap.feedPosts.length > 0 ? snap.feedPosts : prev.feedPosts,
          socialPosts: snap.socialPosts.length > 0 ? snap.socialPosts : prev.socialPosts,
          notifications: snap.notifications,
          messageThreads: snap.messageThreads,
        }
      })
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      const uid = data.session?.user?.id ?? ''
      void syncRemote(uid, data.session?.user)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      const uid = session?.user?.id ?? ''
      if (!uid) {
        setState((prev) => ({ ...prev, isAuthenticated: false }))
      } else {
        void syncRemote(uid, session?.user)
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const showToast = (
    message: string,
    tone: 'emerald' | 'amber' | 'navy' = 'emerald',
  ) => {
    const id = Date.now()
    setToast({ id, message, tone })
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev))
    }, 3600)
  }

  const currentUser = resolveActiveUser(state)

  const pushNotification = (
    prev: CivicStoreState,
    notif: Omit<DemoNotification, 'id' | 'timestamp' | 'read'>,
  ): DemoNotification[] => [
    {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
      read: false,
    },
    ...prev.notifications,
  ]

  const signIn = async (
    email: string,
    password: string,
    expectedRole?: UserRole,
  ): Promise<AuthResult> => {
    if (isSupabaseConfigured) {
      const res = await supabaseSignIn(email, password, expectedRole)
      if (!res.ok) return res
      const snap = await fetchRemoteSnapshot(res.account.id)
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        activeUserId: res.account.id,
        currentRole: res.account.role,
        accounts:
          snap && snap.accounts.length > 0
            ? snap.accounts
            : [res.account, ...prev.accounts.filter((a) => a.id !== res.account.id)],
        proposals: snap && snap.proposals.length > 0 ? snap.proposals : prev.proposals,
        feedPosts: snap && snap.feedPosts.length > 0 ? snap.feedPosts : prev.feedPosts,
        socialPosts:
          snap && snap.socialPosts.length > 0 ? snap.socialPosts : prev.socialPosts,
        notifications: snap ? snap.notifications : prev.notifications,
        messageThreads: snap ? snap.messageThreads : prev.messageThreads,
      }))
      showToast(`Signed in as ${res.account.name} (${res.account.badgeLabel})`)
      return { ok: true, role: res.account.role }
    }

    const normalizedEmail = email.trim().toLowerCase()
    const matched = state.accounts.find(
      (a) => a.email.toLowerCase() === normalizedEmail,
    )
    if (!matched || matched.password !== password) {
      return {
        ok: false,
        error: 'Invalid email or password. Use the demo credentials or sign up below.',
      }
    }
    if (expectedRole && matched.role !== expectedRole) {
      return {
        ok: false,
        error: `This email belongs to a ${matched.role === 'ngo' ? 'Partner NGO' : 'Citizen'} account. Please select that tab.`,
      }
    }
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      activeUserId: matched.id,
      currentRole: matched.role,
    }))
    showToast(`Signed in as ${matched.name} (${matched.badgeLabel})`)
    return { ok: true, role: matched.role }
  }

  const signUp = async (input: SignUpInput): Promise<AuthResult> => {
    if (isSupabaseConfigured) {
      const res = await supabaseSignUp(input)
      if (!res.ok) return res
      if (res.needsEmailConfirmation || !res.account) {
        return {
          ok: true,
          role: input.role,
          message:
            'Account created! Please confirm your email from your inbox, then sign in.',
        }
      }
      const snap = await fetchRemoteSnapshot(res.account.id)
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        activeUserId: res.account!.id,
        currentRole: res.account!.role,
        accounts:
          snap && snap.accounts.length > 0
            ? snap.accounts
            : [res.account!, ...prev.accounts],
      }))
      showToast(`Welcome, ${res.account.name}! Account created.`)
      return { ok: true, role: res.account.role }
    }

    const normalizedEmail = input.email.trim().toLowerCase()
    if (state.accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
      return {
        ok: false,
        error: 'An account with this email already exists. Try signing in instead.',
      }
    }
    const cleanName = input.name.trim()
    const initials = cleanName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2) || 'CT'

    const isNgo = input.role === 'ngo'
    const newAccount: AuthAccount = {
      id: `user-${input.role}-${Date.now()}`,
      name: cleanName,
      email: normalizedEmail,
      password: input.password,
      role: input.role,
      badgeLabel: isNgo ? 'NGO Ecological Partner' : 'Citizen Advocate',
      verifiedLabel: isNgo ? 'Partner NGO' : 'Verified Resident',
      ward: input.ward.trim() || 'Bengaluru Commons',
      organization: isNgo
        ? input.organization?.trim() || `${cleanName} Civic Trust`
        : '',
      bio:
        input.bio?.trim() ||
        (isNgo
          ? 'Partner NGO reviewing neighborhood proposals and ecological feasibility.'
          : 'Active citizen contributor co-designing safer, greener public spaces.'),
      avatarInitials: initials,
      accentBg: isNgo
        ? 'bg-teal-900 text-emerald-100'
        : 'bg-emerald-800 text-white',
      highlights: [
        isNgo ? 'Registered Partner NGO Account' : 'Registered Citizen Account',
      ],
    }

    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      activeUserId: newAccount.id,
      currentRole: newAccount.role,
      accounts: [newAccount, ...prev.accounts],
    }))
    showToast(`Welcome, ${newAccount.name}! Account created.`)
    return { ok: true, role: newAccount.role }
  }

  const signOut = () => {
    if (isSupabaseConfigured) {
      void supabaseSignOut()
    }
    setState((prev) => ({ ...prev, isAuthenticated: false }))
    showToast('Signed out of ನಮ್ಮcity.', 'navy')
  }

  const updateProfile = (input: UpdateProfileInput) => {
    const cleanName = input.name.trim()
    const cleanWard = input.ward.trim()
    const cleanOrg = currentUser.role === 'ngo' ? input.organization.trim() : ''
    const cleanBio = input.bio.trim()
    const cleanAvatarUrl = input.avatarUrl
    const initials =
      cleanName
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
        .slice(0, 2) || 'CT'

    setState((prev) => {
      const accounts = prev.accounts.map((acc) =>
        acc.id === prev.activeUserId
          ? {
              ...acc,
              name: cleanName || acc.name,
              ward: cleanWard || acc.ward,
              organization: acc.role === 'ngo' ? cleanOrg || acc.organization : '',
              bio: cleanBio,
              avatarInitials: initials,
              avatarUrl: cleanAvatarUrl,
            }
          : acc,
      )
      const proposals = prev.proposals.map((p) =>
        p.authorId === prev.activeUserId ? { ...p, authorName: cleanName || p.authorName } : p,
      )
      const feedPosts = prev.feedPosts.map((f) =>
        f.authorId === prev.activeUserId
          ? {
              ...f,
              authorName: cleanName || f.authorName,
              authorWard: cleanWard || f.authorWard,
              authorBio: cleanBio,
            }
          : f,
      )
      const socialPosts = prev.socialPosts.map((sp) =>
        sp.authorId === prev.activeUserId
          ? {
              ...sp,
              authorName: cleanName || sp.authorName,
              authorWard: cleanWard || sp.authorWard,
              authorInitials: initials,
            }
          : sp,
      )
      return { ...prev, accounts, proposals, feedPosts, socialPosts }
    })
    if (isSupabaseConfigured) {
      void supabaseUpdateProfile(state.activeUserId, {
        name: cleanName || currentUser.name,
        ward: cleanWard || currentUser.ward,
        organization: currentUser.role === 'ngo' ? cleanOrg || currentUser.organization : '',
        bio: cleanBio,
        avatarInitials: initials,
        avatarUrl: cleanAvatarUrl,
      }).then((uploadedUrl) => {
        if (!uploadedUrl || uploadedUrl === cleanAvatarUrl) return
        setState((prev) => ({
          ...prev,
          accounts: prev.accounts.map((acc) =>
            acc.id === prev.activeUserId ? { ...acc, avatarUrl: uploadedUrl } : acc,
          ),
        }))
      })
    }
    showToast('Profile updated!')
  }

  const createProposal = (input: CreateProposalInput): string => {
    const id = `prop-${Date.now()}`
    const nowIso = new Date().toISOString()
    const today = nowIso.slice(0, 10)
    const author = resolveActiveUser(state)

    const newProposal: Proposal = {
      id,
      title: input.title.trim(),
      problemDescription: input.problemDescription.trim(),
      suggestedImprovements: input.suggestedImprovements.trim(),
      expectedBenefit: input.expectedBenefit?.trim() ?? '',
      category: input.category ?? 'Community Plazas',
      placeId: input.placeId,
      locationName: input.locationName.trim(),
      ward: input.ward.trim(),
      address: input.address,
      beforeImage: input.beforeImages?.[0] || input.beforeImage,
      beforeImages: input.beforeImages?.length
        ? input.beforeImages
        : [input.beforeImage],
      afterImage: input.afterImages?.[0] || input.afterImage,
      afterImages: input.afterImages?.length
        ? input.afterImages
        : input.afterImage
          ? [input.afterImage]
          : undefined,
      aiConceptNote: input.aiConceptNote,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBadge: author.verifiedLabel,
      createdAt: nowIso,
      likes: 1,
      starredCount: 1,
      likedByMe: true,
      starredByMe: true,
      bookmarkedByMe: false,
      stage: 'Submitted',
      ngoSupported: false,
      ngoAssessments: [],
      timeline: [
        {
          stage: 'Submitted',
          date: today,
          actor: author.name,
          actorRole: author.role,
          note: 'Proposal submitted via ನಮ್ಮcity.',
          isSimulated: true,
        },
      ],
      comments: [],
      estimatedBudgetDemo: 'Pending Assessment',
      tags: input.tags?.length
        ? input.tags
        : [(input.category ?? 'Community Plazas').split(' ')[0], 'Bengaluru'],
    }

    const newFeedPost: FeedPost = {
      id: `feed-${Date.now()}`,
      proposalId: id,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBadge: author.verifiedLabel,
      authorWard: author.ward,
      authorBio: author.bio,
      category: input.category ?? 'Community Plazas',
      locationName: input.locationName.trim(),
      ward: input.ward.trim(),
      title: input.title.trim(),
      content: `${input.problemDescription.trim()} — Proposed idea: ${input.suggestedImprovements.trim()}`,
      image: input.beforeImage,
      createdAt: nowIso,
      likes: 1,
      stars: 1,
      likedByMe: true,
      starredByMe: true,
      bookmarkedByMe: false,
      comments: [],
      tags: newProposal.tags,
    }

    setState((prev) => ({
      ...prev,
      proposals: [newProposal, ...prev.proposals],
      feedPosts: [newFeedPost, ...prev.feedPosts],
    }))

    if (isSupabaseConfigured) {
      void (async () => {
        const beforeUrls = await Promise.all(
          (newProposal.beforeImages ?? [newProposal.beforeImage]).map((src) =>
            uploadMediaToSupabase(src, 'proposals', author.id),
          ),
        )
        const afterUrls = newProposal.afterImages
          ? await Promise.all(
              newProposal.afterImages.map((src) =>
                uploadMediaToSupabase(src, 'proposals', author.id),
              ),
            )
          : newProposal.afterImage
            ? [await uploadMediaToSupabase(newProposal.afterImage, 'proposals', author.id)]
            : undefined

        const syncedProposal: Proposal = {
          ...newProposal,
          beforeImage: beforeUrls[0] || newProposal.beforeImage,
          beforeImages: beforeUrls,
          afterImage: afterUrls?.[0] ?? newProposal.afterImage,
          afterImages: afterUrls ?? newProposal.afterImages,
        }
        const syncedFeed: FeedPost = {
          ...newFeedPost,
          image: syncedProposal.beforeImage,
        }
        setState((prev) => ({
          ...prev,
          proposals: prev.proposals.map((p) => (p.id === id ? syncedProposal : p)),
          feedPosts: prev.feedPosts.map((f) =>
            f.proposalId === id ? syncedFeed : f,
          ),
        }))
        await supabaseUpsertProposal(syncedProposal, {
          likedByUsers: [author.id],
          starredByUsers: [author.id],
        })
        await supabaseUpsertFeedPost(syncedFeed)
      })()
    }

    showToast('Proposal submitted & published to CivicFeed!')
    return id
  }

  const updateOwnProposal = (proposalId: string, input: UpdateProposalInput) => {
    setState((prev) => {
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId || p.authorId !== prev.activeUserId) return p
        return {
          ...p,
          title: input.title.trim(),
          problemDescription: input.problemDescription.trim(),
          suggestedImprovements: input.suggestedImprovements.trim(),
          locationName: input.locationName.trim(),
          ward: input.ward.trim(),
          address: input.address,
          afterImage: input.afterImage,
        }
      })
      const feedPosts = prev.feedPosts.map((f) => {
        if (f.proposalId !== proposalId || f.authorId !== prev.activeUserId) return f
        return {
          ...f,
          title: input.title.trim(),
          content: `${input.problemDescription.trim()} — Proposed idea: ${input.suggestedImprovements.trim()}`,
          locationName: input.locationName.trim(),
          ward: input.ward.trim(),
        }
      })
      return { ...prev, proposals, feedPosts }
    })
    if (isSupabaseConfigured) {
      const target = state.proposals.find((p) => p.id === proposalId)
      if (target && target.authorId === state.activeUserId) {
        const updatedProposal: Proposal = {
          ...target,
          title: input.title.trim(),
          problemDescription: input.problemDescription.trim(),
          suggestedImprovements: input.suggestedImprovements.trim(),
          locationName: input.locationName.trim(),
          ward: input.ward.trim(),
          address: input.address,
          afterImage: input.afterImage,
        }
        void supabaseUpsertProposal(updatedProposal)
      }
      const linkedFeed = state.feedPosts.find(
        (f) => f.proposalId === proposalId && f.authorId === state.activeUserId,
      )
      if (linkedFeed) {
        void supabaseUpsertFeedPost({
          ...linkedFeed,
          title: input.title.trim(),
          content: `${input.problemDescription.trim()} — Proposed idea: ${input.suggestedImprovements.trim()}`,
          locationName: input.locationName.trim(),
          ward: input.ward.trim(),
        })
      }
    }
    showToast('Proposal updated!')
  }

  const deleteOwnProposal = (proposalId: string) => {
    setState((prev) => {
      const target = prev.proposals.find((p) => p.id === proposalId)
      if (!target || target.authorId !== prev.activeUserId) return prev
      return {
        ...prev,
        proposals: prev.proposals.filter((p) => p.id !== proposalId),
        feedPosts: prev.feedPosts.filter((f) => f.proposalId !== proposalId),
        notifications: prev.notifications.filter(
          (n) => n.linkTo !== `/proposals/${proposalId}`,
        ),
      }
    })
    if (isSupabaseConfigured) {
      void supabaseDeleteProposal(proposalId)
    }
    showToast('Proposal deleted.', 'amber')
  }

  const toggleProposalLike = (proposalId: string) => {
    setState((prev) => {
      let nextLiked = false
      let proposalTitle = ''
      let proposalAuthorId = ''
      const actor = resolveActiveUser(prev)
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        nextLiked = !p.likedByMe
        proposalTitle = p.title
        proposalAuthorId = p.authorId
        return {
          ...p,
          likedByMe: nextLiked,
          likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
        }
      })
      const feedPosts = prev.feedPosts.map((f) => {
        if (f.proposalId !== proposalId) return f
        return {
          ...f,
          likedByMe: nextLiked,
          likes: Math.max(0, f.likes + (nextLiked ? 1 : -1)),
        }
      })
      const shouldNotify =
        nextLiked && Boolean(proposalAuthorId) && proposalAuthorId !== actor.id
      return {
        ...prev,
        proposals,
        feedPosts,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: 'Proposal Liked',
              message: `${actor.name} liked your proposal "${proposalTitle}".`,
              type: 'like',
              linkTo: `/proposals/${proposalId}`,
              recipientUserId: proposalAuthorId,
            })
          : prev.notifications,
      }
    })
    if (isSupabaseConfigured) {
      const target = state.proposals.find((p) => p.id === proposalId)
      const actor = resolveActiveUser(state)
      if (target) {
        const nextLiked = !target.likedByMe
        const nextCount = Math.max(0, target.likes + (nextLiked ? 1 : -1))
        void supabaseToggleArrayFlag(
          'proposals',
          proposalId,
          'liked_by_users',
          actor.id,
          nextLiked,
          'likes',
          nextCount,
        )
        if (nextLiked && target.authorId && target.authorId !== actor.id) {
          void supabaseInsertNotification({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: 'Proposal Liked',
            message: `${actor.name} liked your proposal "${target.title}".`,
            type: 'like',
            timestamp: new Date().toISOString(),
            read: false,
            linkTo: `/proposals/${proposalId}`,
            recipientUserId: target.authorId,
          })
        }
      }
    }
  }

  const toggleProposalStar = (proposalId: string) => {
    setState((prev) => {
      let nextStarred = false
      let proposalTitle = ''
      let proposalAuthorId = ''
      let proposalNgoSupported = false
      const actor = resolveActiveUser(prev)
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        nextStarred = !p.starredByMe
        proposalTitle = p.title
        proposalAuthorId = p.authorId
        proposalNgoSupported = p.ngoSupported
        return {
          ...p,
          starredByMe: nextStarred,
          starredCount: Math.max(0, p.starredCount + (nextStarred ? 1 : -1)),
        }
      })
      const feedPosts = prev.feedPosts.map((f) => {
        if (f.proposalId !== proposalId) return f
        return {
          ...f,
          starredByMe: nextStarred,
          stars: Math.max(0, f.stars + (nextStarred ? 1 : -1)),
        }
      })
      let notifications = prev.notifications
      if (nextStarred) {
        if (proposalAuthorId && proposalAuthorId !== actor.id) {
          notifications = pushNotification(
            { ...prev, notifications },
            {
              title: 'Priority Star Received',
              message: `${actor.name} priority-starred your proposal "${proposalTitle}".`,
              type: 'star',
              linkTo: `/proposals/${proposalId}`,
              recipientUserId: proposalAuthorId,
            },
          )
        }
        if (proposalNgoSupported && actor.role !== 'ngo') {
          notifications = pushNotification(
            { ...prev, notifications },
            {
              title: 'NGO-Backed Proposal Starred',
              message: `${actor.name} priority-starred NGO-backed "${proposalTitle}".`,
              type: 'star',
              linkTo: `/proposals/${proposalId}`,
              recipientRole: 'ngo',
            },
          )
        }
      }
      return {
        ...prev,
        proposals,
        feedPosts,
        notifications,
      }
    })
    if (isSupabaseConfigured) {
      const target = state.proposals.find((p) => p.id === proposalId)
      const actor = resolveActiveUser(state)
      if (target) {
        const nextStarred = !target.starredByMe
        const nextCount = Math.max(0, target.starredCount + (nextStarred ? 1 : -1))
        void supabaseToggleArrayFlag(
          'proposals',
          proposalId,
          'starred_by_users',
          actor.id,
          nextStarred,
          'starred_count',
          nextCount,
        )
        if (nextStarred && target.authorId && target.authorId !== actor.id) {
          void supabaseInsertNotification({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: 'Priority Star Received',
            message: `${actor.name} priority-starred your proposal "${target.title}".`,
            type: 'star',
            timestamp: new Date().toISOString(),
            read: false,
            linkTo: `/proposals/${proposalId}`,
            recipientUserId: target.authorId,
          })
        }
      }
    }
  }

  const toggleProposalBookmark = (proposalId: string) => {
    setState((prev) => {
      let nextSaved = false
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        nextSaved = !p.bookmarkedByMe
        return { ...p, bookmarkedByMe: nextSaved }
      })
      const feedPosts = prev.feedPosts.map((f) =>
        f.proposalId === proposalId ? { ...f, bookmarkedByMe: nextSaved } : f,
      )
      showToast(nextSaved ? 'Saved to Profile bookmarks' : 'Removed from bookmarks')
      return { ...prev, proposals, feedPosts }
    })
    if (isSupabaseConfigured) {
      const target = state.proposals.find((p) => p.id === proposalId)
      if (target) {
        void supabaseToggleArrayFlag(
          'proposals',
          proposalId,
          'bookmarked_by_users',
          currentUser.id,
          !target.bookmarkedByMe,
        )
      }
    }
  }

  const addProposalComment = (
    proposalId: string,
    content: string,
    parentCommentId?: string,
  ) => {
    const trimmed = content.trim()
    if (!trimmed) return
    setState((prev) => {
      const user = resolveActiveUser(prev)
      const proposals = prev.proposals.map((p) =>
        p.id === proposalId
          ? { ...p, comments: appendComment(p.comments, user, trimmed, parentCommentId) }
          : p,
      )
      const feedPosts = prev.feedPosts.map((f) =>
        f.proposalId === proposalId
          ? { ...f, comments: appendComment(f.comments, user, trimmed, parentCommentId) }
          : f,
      )
      return { ...prev, proposals, feedPosts }
    })
    if (isSupabaseConfigured) {
      const target = state.proposals.find((p) => p.id === proposalId)
      if (target) {
        const updatedComments = appendComment(
          target.comments,
          currentUser,
          trimmed,
          parentCommentId,
        )
        void supabaseUpsertProposal({ ...target, comments: updatedComments })
      }
    }
    showToast(parentCommentId ? 'Reply posted' : 'Comment posted')
  }

  const createFeedPost = (input: CreateFeedPostInput): string => {
    const id = `feed-${Date.now()}`
    const author = resolveActiveUser(state)
    const post: FeedPost = {
      id,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBadge: author.verifiedLabel,
      authorWard: author.ward,
      authorBio: author.bio,
      category: input.category ?? 'Community Plazas',
      locationName: input.locationName.trim(),
      ward: input.ward.trim(),
      title: input.title.trim(),
      content: input.content.trim(),
      image: input.image,
      createdAt: new Date().toISOString(),
      likes: 1,
      stars: 0,
      likedByMe: true,
      starredByMe: false,
      bookmarkedByMe: false,
      comments: [],
      tags: input.tags?.length ? input.tags : ['CivicFeed', 'Bengaluru'],
    }
    setState((prev) => ({
      ...prev,
      feedPosts: [post, ...prev.feedPosts],
    }))
    showToast('Post published to CivicFeed!')
    return id
  }

  const toggleFeedLike = (postId: string) => {
    const target = state.feedPosts.find((f) => f.id === postId)
    if (target?.proposalId) {
      toggleProposalLike(target.proposalId)
      return
    }
    setState((prev) => {
      let nextLiked = false
      let postTitle = ''
      let postAuthorId = ''
      const actor = resolveActiveUser(prev)
      const feedPosts = prev.feedPosts.map((f) => {
        if (f.id !== postId) return f
        nextLiked = !f.likedByMe
        postTitle = f.title
        postAuthorId = f.authorId
        return {
          ...f,
          likedByMe: nextLiked,
          likes: Math.max(0, f.likes + (nextLiked ? 1 : -1)),
        }
      })
      const shouldNotify =
        nextLiked && Boolean(postAuthorId) && postAuthorId !== actor.id
      return {
        ...prev,
        feedPosts,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: 'Post Liked on CivicFeed',
              message: `${actor.name} liked your post "${postTitle}".`,
              type: 'like',
              linkTo: '/feed',
              recipientUserId: postAuthorId,
            })
          : prev.notifications,
      }
    })
  }

  const toggleFeedStar = (postId: string) => {
    const target = state.feedPosts.find((f) => f.id === postId)
    if (target?.proposalId) {
      toggleProposalStar(target.proposalId)
      return
    }
    setState((prev) => {
      let nextStarred = false
      let postTitle = ''
      let postAuthorId = ''
      const actor = resolveActiveUser(prev)
      const feedPosts = prev.feedPosts.map((f) => {
        if (f.id !== postId) return f
        nextStarred = !f.starredByMe
        postTitle = f.title
        postAuthorId = f.authorId
        return {
          ...f,
          starredByMe: nextStarred,
          stars: Math.max(0, f.stars + (nextStarred ? 1 : -1)),
        }
      })
      const shouldNotify =
        nextStarred && Boolean(postAuthorId) && postAuthorId !== actor.id
      return {
        ...prev,
        feedPosts,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: 'Priority Star on CivicFeed',
              message: `${actor.name} priority-starred your post "${postTitle}".`,
              type: 'star',
              linkTo: '/feed',
              recipientUserId: postAuthorId,
            })
          : prev.notifications,
      }
    })
  }

  const toggleFeedBookmark = (postId: string) => {
    const target = state.feedPosts.find((f) => f.id === postId)
    if (target?.proposalId) {
      toggleProposalBookmark(target.proposalId)
      return
    }
    setState((prev) => {
      let nextSaved = false
      const feedPosts = prev.feedPosts.map((f) => {
        if (f.id !== postId) return f
        nextSaved = !f.bookmarkedByMe
        return { ...f, bookmarkedByMe: nextSaved }
      })
      showToast(nextSaved ? 'Post bookmarked' : 'Bookmark removed')
      return { ...prev, feedPosts }
    })
  }

  const addFeedComment = (
    postId: string,
    content: string,
    parentCommentId?: string,
  ) => {
    const target = state.feedPosts.find((f) => f.id === postId)
    if (target?.proposalId) {
      addProposalComment(target.proposalId, content, parentCommentId)
      return
    }
    const trimmed = content.trim()
    if (!trimmed) return
    setState((prev) => {
      const user = resolveActiveUser(prev)
      return {
        ...prev,
        feedPosts: prev.feedPosts.map((f) =>
          f.id === postId
            ? { ...f, comments: appendComment(f.comments, user, trimmed, parentCommentId) }
            : f,
        ),
      }
    })
    showToast(parentCommentId ? 'Reply posted' : 'Comment posted')
  }

  const reportFeedPost = (postId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      feedPosts: prev.feedPosts.map((f) =>
        f.id === postId ? { ...f, reportedByMe: true, reportReason: reason } : f,
      ),
    }))
    showToast('Report logged for community moderation review.', 'amber')
  }

  const advanceProposalStage = (
    proposalId: string,
    targetStage: ProjectStage,
    note: string,
  ) => {
    setState((prev) => {
      const actor = resolveActiveUser(prev)
      const today = new Date().toISOString().slice(0, 10)
      let title = ''
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        title = p.title
        return {
          ...p,
          stage: targetStage,
          timeline: [
            ...p.timeline,
            {
              stage: targetStage,
              date: today,
              actor: `${actor.name} (${actor.badgeLabel})`,
              actorRole: actor.role,
              note: note.trim() || `Stage updated to ${targetStage}.`,
              isSimulated: true as const,
            },
          ],
        }
      })
      void title
      return {
        ...prev,
        proposals,
      }
    })
    showToast(`Stage updated to "${targetStage}"`)
  }

  const toggleNgoSupport = (proposalId: string) => {
    let wasSupported = false
    setState((prev) => {
      const ngo = resolveActiveUser(prev)
      let endorsedTitle = ''
      let proposalAuthorId = ''
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        wasSupported = !p.ngoSupported
        endorsedTitle = p.title
        proposalAuthorId = p.authorId
        return { ...p, ngoSupported: wasSupported }
      })
      const shouldNotify =
        wasSupported && Boolean(proposalAuthorId) && proposalAuthorId !== ngo.id
      return {
        ...prev,
        proposals,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: 'NGO Accepted Proposal',
              message: `${ngo.organization} accepted and endorsed "${endorsedTitle}".`,
              type: 'ngo',
              linkTo: `/proposals/${proposalId}`,
              recipientUserId: proposalAuthorId,
            })
          : prev.notifications,
      }
    })
    showToast(
      wasSupported
        ? 'NGO Partner endorsement added'
        : 'NGO endorsement removed',
    )
  }

  const takeProposal = (proposalId: string) => {
    const ngo = resolveActiveUser(state)
    const today = new Date().toISOString().slice(0, 10)
    setState((prev) => {
      let claimedTitle = ''
      let proposalAuthorId = ''
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        if (p.assignedNgoId && p.assignedNgoId !== ngo.id) return p
        claimedTitle = p.title
        proposalAuthorId = p.authorId
        const nextStage: ProjectStage =
          p.stage === 'Completed' || p.stage === 'In Progress'
            ? p.stage
            : 'Approved'
        return {
          ...p,
          ngoSupported: true,
          assignedNgoId: ngo.id,
          assignedNgoName: ngo.organization,
          assignedNgoLead: ngo.name,
          ngoWorkStatus: 'Accepted' as const,
          ngoProgressNote: `Accepted by ${ngo.organization} (${ngo.name}) for field scoping & execution.`,
          stage: nextStage,
          timeline: [
            ...p.timeline,
            {
              stage: nextStage,
              date: today,
              actor: `${ngo.name} (${ngo.organization})`,
              actorRole: 'ngo' as const,
              note: `Proposal taken by ${ngo.organization} to plan and execute.`,
              isSimulated: true as const,
            },
          ],
        }
      })
      const shouldNotify =
        Boolean(claimedTitle) && Boolean(proposalAuthorId) && proposalAuthorId !== ngo.id
      return {
        ...prev,
        proposals,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: 'NGO Took Your Proposal',
              message: `${ngo.organization} accepted "${claimedTitle}" and started work.`,
              type: 'ngo',
              linkTo: `/proposals/${proposalId}`,
              recipientUserId: proposalAuthorId,
            })
          : prev.notifications,
      }
    })
    if (isSupabaseConfigured) {
      const target = state.proposals.find((p) => p.id === proposalId)
      if (target && (!target.assignedNgoId || target.assignedNgoId === ngo.id)) {
        const nextStage: ProjectStage =
          target.stage === 'Completed' || target.stage === 'In Progress'
            ? target.stage
            : 'Approved'
        const updatedProposal: Proposal = {
          ...target,
          ngoSupported: true,
          assignedNgoId: ngo.id,
          assignedNgoName: ngo.organization,
          assignedNgoLead: ngo.name,
          ngoWorkStatus: 'Accepted',
          ngoProgressNote: `Accepted by ${ngo.organization} (${ngo.name}) for field scoping & execution.`,
          stage: nextStage,
          timeline: [
            ...target.timeline,
            {
              stage: nextStage,
              date: today,
              actor: `${ngo.name} (${ngo.organization})`,
              actorRole: 'ngo',
              note: `Proposal taken by ${ngo.organization} to plan and execute.`,
              isSimulated: true,
            },
          ],
        }
        void supabaseUpsertProposal(updatedProposal)
        if (target.authorId && target.authorId !== ngo.id) {
          void supabaseInsertNotification({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: 'NGO Took Your Proposal',
            message: `${ngo.organization} accepted "${target.title}" and started work.`,
            type: 'ngo',
            timestamp: new Date().toISOString(),
            read: false,
            linkTo: `/proposals/${proposalId}`,
            recipientUserId: target.authorId,
          })
        }
      }
    }
    showToast(`Proposal taken by ${ngo.organization}`)
  }

  const updateNgoWork = (
    proposalId: string,
    workStatus: NGOWorkStatus,
    progressNote: string,
    targetDate?: string,
  ) => {
    const ngo = resolveActiveUser(state)
    const today = new Date().toISOString().slice(0, 10)
    const stageMap: Record<NGOWorkStatus, ProjectStage> = {
      Open: 'Submitted',
      Accepted: 'Approved',
      Planning: 'Ready for Implementation',
      'In Progress': 'In Progress',
      Completed: 'Completed',
    }
    const mappedStage = stageMap[workStatus]
    const cleanNote = progressNote.trim()

    setState((prev) => {
      let updatedTitle = ''
      let proposalAuthorId = ''
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        updatedTitle = p.title
        proposalAuthorId = p.authorId
        return {
          ...p,
          ngoSupported: true,
          assignedNgoId: p.assignedNgoId ?? ngo.id,
          assignedNgoName: p.assignedNgoName ?? ngo.organization,
          assignedNgoLead: p.assignedNgoLead ?? ngo.name,
          ngoWorkStatus: workStatus,
          ngoProgressNote: cleanNote || p.ngoProgressNote,
          ngoTargetDate: targetDate?.trim() || p.ngoTargetDate,
          stage: mappedStage,
          timeline: [
            ...p.timeline,
            {
              stage: mappedStage,
              date: today,
              actor: `${ngo.name} (${ngo.organization})`,
              actorRole: 'ngo' as const,
              note: cleanNote || `NGO work status updated to ${workStatus}.`,
              isSimulated: true as const,
            },
          ],
        }
      })
      const shouldNotify =
        workStatus === 'Completed' &&
        Boolean(proposalAuthorId) &&
        proposalAuthorId !== ngo.id
      return {
        ...prev,
        proposals,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: 'NGO Project Completed',
              message: `${ngo.organization} marked "${updatedTitle}" as Completed.`,
              type: 'ngo',
              linkTo: `/proposals/${proposalId}`,
              recipientUserId: proposalAuthorId,
            })
          : prev.notifications,
      }
    })
    if (isSupabaseConfigured) {
      const target = state.proposals.find((p) => p.id === proposalId)
      if (target) {
        const updatedProposal: Proposal = {
          ...target,
          ngoSupported: true,
          assignedNgoId: target.assignedNgoId ?? ngo.id,
          assignedNgoName: target.assignedNgoName ?? ngo.organization,
          assignedNgoLead: target.assignedNgoLead ?? ngo.name,
          ngoWorkStatus: workStatus,
          ngoProgressNote: cleanNote || target.ngoProgressNote,
          ngoTargetDate: targetDate?.trim() || target.ngoTargetDate,
          stage: mappedStage,
          timeline: [
            ...target.timeline,
            {
              stage: mappedStage,
              date: today,
              actor: `${ngo.name} (${ngo.organization})`,
              actorRole: 'ngo',
              note: cleanNote || `NGO work status updated to ${workStatus}.`,
              isSimulated: true,
            },
          ],
        }
        void supabaseUpsertProposal(updatedProposal)
        if (
          workStatus === 'Completed' &&
          target.authorId &&
          target.authorId !== ngo.id
        ) {
          void supabaseInsertNotification({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: 'NGO Project Completed',
            message: `${ngo.organization} marked "${target.title}" as Completed.`,
            type: 'ngo',
            timestamp: new Date().toISOString(),
            read: false,
            linkTo: `/proposals/${proposalId}`,
            recipientUserId: target.authorId,
          })
        }
      }
    }
    showToast(`Work status updated to "${workStatus}"`)
  }

  const releaseProposal = (proposalId: string) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => {
        if (p.id !== proposalId || p.assignedNgoId !== prev.activeUserId) return p
        return {
          ...p,
          assignedNgoId: undefined,
          assignedNgoName: undefined,
          assignedNgoLead: undefined,
          ngoWorkStatus: 'Open' as const,
          ngoProgressNote: undefined,
          ngoTargetDate: undefined,
          ngoSupported: p.ngoAssessments.length > 0,
        }
      }),
    }))
    showToast('Proposal returned to Open queue.', 'navy')
  }

  const submitNgoAssessment = (
    proposalId: string,
    ecologicalScore: number,
    communityImpactScore: number,
    feasibilitySummary: string,
    recommendation: NGORecommendation = 'Recommended',
  ) => {
    setState((prev) => {
      const ngo = resolveActiveUser(prev)
      const assessment: NGOAssessment = {
        id: `ngo-assess-${Date.now()}`,
        ngoName: ngo.organization,
        assessorName: ngo.name,
        ecologicalScore,
        communityImpactScore,
        recommendation,
        feasibilitySummary: feasibilitySummary.trim(),
        createdAt: new Date().toISOString(),
      }
      let title = ''
      let proposalAuthorId = ''
      const proposals = prev.proposals.map((p) => {
        if (p.id !== proposalId) return p
        title = p.title
        proposalAuthorId = p.authorId
        return {
          ...p,
          ngoSupported: recommendation !== 'Not Feasible' ? true : p.ngoSupported,
          ngoAssessments: [assessment, ...p.ngoAssessments],
        }
      })
      const shouldNotify =
        recommendation !== 'Not Feasible' &&
        Boolean(proposalAuthorId) &&
        proposalAuthorId !== ngo.id
      return {
        ...prev,
        proposals,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: `NGO Accepted & Scored (${recommendation})`,
              message: `${ngo.organization} reviewed "${title}" (${ecologicalScore}/100 Eco).`,
              type: 'ngo',
              linkTo: `/proposals/${proposalId}`,
              recipientUserId: proposalAuthorId,
            })
          : prev.notifications,
      }
    })
    showToast('NGO Expert Assessment recorded!')
  }

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }))
    if (isSupabaseConfigured) {
      void supabaseMarkNotificationRead(id)
    }
  }

  const markAllNotificationsRead = () => {
    setState((prev) => {
      const active = resolveActiveUser(prev)
      return {
        ...prev,
        notifications: prev.notifications.map((n) =>
          isNotificationForUser(n, active.id, active.role)
            ? { ...n, read: true }
            : n,
        ),
      }
    })
    if (isSupabaseConfigured) {
      void supabaseMarkAllNotificationsRead(currentUser.id)
    }
    showToast('All your notifications marked as read.')
  }

  const sendDirectMessage = (threadId: string, text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setState((prev) => {
      const sender = resolveActiveUser(prev)
      const otherRole: UserRole = prev.currentRole === 'citizen' ? 'ngo' : 'citizen'
      const newMessage: DirectMessage = {
        id: `dm-${Date.now()}`,
        senderId: sender.id,
        senderRole: prev.currentRole,
        senderName: sender.name,
        text: trimmed,
        createdAt: new Date().toISOString(),
      }
      const messageThreads = prev.messageThreads.map((t) => {
        if (t.id !== threadId) return t
        const nextUnreadByUser: Record<string, number> = {
          ...(t.unreadByUser ?? {}),
          [sender.id]: 0,
        }
        for (const pid of t.participantIds ?? []) {
          if (pid !== sender.id) {
            nextUnreadByUser[pid] = (nextUnreadByUser[pid] ?? 0) + 1
          }
        }
        return {
          ...t,
          unreadByUser: nextUnreadByUser,
          unreadByRole: {
            ...t.unreadByRole,
            [prev.currentRole]: 0,
            [otherRole]: (t.unreadByRole[otherRole] ?? 0) + 1,
          },
          messages: [...t.messages, newMessage],
        }
      })
      return {
        ...prev,
        messageThreads,
      }
    })
    if (isSupabaseConfigured) {
      const target = state.messageThreads.find((t) => t.id === threadId)
      if (target) {
        const sender = resolveActiveUser(state)
        const nextUnreadByUser: Record<string, number> = {
          ...(target.unreadByUser ?? {}),
          [sender.id]: 0,
        }
        for (const pid of target.participantIds ?? []) {
          if (pid !== sender.id) {
            nextUnreadByUser[pid] = (nextUnreadByUser[pid] ?? 0) + 1
          }
        }
        void supabaseUpsertThread({
          ...target,
          unreadByUser: nextUnreadByUser,
          messages: [
            ...target.messages,
            {
              id: `dm-${Date.now()}`,
              senderId: sender.id,
              senderRole: state.currentRole,
              senderName: sender.name,
              text: trimmed,
              createdAt: new Date().toISOString(),
            },
          ],
        })
      }
    }
  }

  const markThreadRead = (threadId: string) => {
    setState((prev) => {
      const active = resolveActiveUser(prev)
      const target = prev.messageThreads.find((t) => t.id === threadId)
      const unreadForMe = target?.unreadByUser
        ? (target.unreadByUser[active.id] ?? 0)
        : (target?.unreadByRole[prev.currentRole] ?? 0)
      if (!target || unreadForMe === 0) {
        return prev
      }
      return {
        ...prev,
        messageThreads: prev.messageThreads.map((t) =>
          t.id === threadId
            ? {
                ...t,
                unreadByUser: {
                  ...(t.unreadByUser ?? {}),
                  [active.id]: 0,
                },
                unreadByRole: {
                  ...t.unreadByRole,
                  [prev.currentRole]: 0,
                },
              }
            : t,
        ),
      }
    })
  }

  const openOrCreateDirectThread = (
    targetUserId: string,
    proposalId?: string,
  ): string => {
    const active = resolveActiveUser(state)
    let targetAccount: DemoUser | undefined = state.accounts.find(
      (a) => a.id === targetUserId,
    )
    if (!targetAccount) {
      const fromSocial = state.socialPosts.find((p) => p.authorId === targetUserId)
      const fromFeed = state.feedPosts.find((f) => f.authorId === targetUserId)
      const fromProposal = state.proposals.find((p) => p.authorId === targetUserId)
      if (fromSocial) {
        targetAccount = {
          id: fromSocial.authorId,
          name: fromSocial.authorName,
          role: fromSocial.authorRole,
          badgeLabel: fromSocial.authorRole === 'ngo' ? 'NGO Ecological Partner' : 'Citizen Advocate',
          verifiedLabel: fromSocial.authorBadge,
          ward: fromSocial.authorWard,
          organization: '',
          bio: '',
          avatarInitials: fromSocial.authorInitials,
          accentBg: fromSocial.authorAccentBg,
          highlights: [],
        }
      } else if (fromFeed) {
        const initials =
          fromFeed.authorName
            .split(/\s+/)
            .map((n) => n[0]?.toUpperCase() ?? '')
            .join('')
            .slice(0, 2) || 'NC'
        targetAccount = {
          id: fromFeed.authorId,
          name: fromFeed.authorName,
          role: fromFeed.authorRole,
          badgeLabel: fromFeed.authorRole === 'ngo' ? 'NGO Ecological Partner' : 'Citizen Advocate',
          verifiedLabel: fromFeed.authorBadge,
          ward: fromFeed.authorWard,
          organization: '',
          bio: fromFeed.authorBio,
          avatarInitials: initials,
          accentBg:
            fromFeed.authorRole === 'ngo'
              ? 'bg-teal-900 text-emerald-100'
              : 'bg-emerald-800 text-white',
          highlights: [],
        }
      } else if (fromProposal) {
        const initials =
          fromProposal.authorName
            .split(/\s+/)
            .map((n) => n[0]?.toUpperCase() ?? '')
            .join('')
            .slice(0, 2) || 'NC'
        targetAccount = {
          id: fromProposal.authorId,
          name: fromProposal.authorName,
          role: fromProposal.authorRole,
          badgeLabel: fromProposal.authorRole === 'ngo' ? 'NGO Ecological Partner' : 'Citizen Advocate',
          verifiedLabel: fromProposal.authorBadge,
          ward: fromProposal.ward,
          organization: '',
          bio: '',
          avatarInitials: initials,
          accentBg:
            fromProposal.authorRole === 'ngo'
              ? 'bg-teal-900 text-emerald-100'
              : 'bg-emerald-800 text-white',
          highlights: [],
        }
      }
    }
    if (!targetAccount || targetAccount.id === active.id) {
      return state.messageThreads.find((t) => t.participantIds?.includes(active.id))?.id ?? ''
    }

    const existing = state.messageThreads.find((t) => {
      const ids = t.participantIds ?? []
      return ids.includes(active.id) && ids.includes(targetAccount.id)
    })
    if (existing) return existing.id

    const proposal = proposalId
      ? state.proposals.find((p) => p.id === proposalId)
      : undefined
    const threadId = `dm-${active.id}-${targetAccount.id}-${Date.now()}`
    const citizenParticipant = active.role === 'citizen' ? active : targetAccount
    const ngoParticipant =
      active.role === 'ngo'
        ? active
        : targetAccount.role === 'ngo'
          ? targetAccount
          : null

    const newThread: MessageThread = {
      id: threadId,
      title: proposal ? proposal.title : `Direct chat with ${targetAccount.name}`,
      proposalId: proposal?.id,
      ward: proposal ? proposal.ward : targetAccount.ward,
      citizenName: citizenParticipant.name,
      ngoName: ngoParticipant ? ngoParticipant.organization : targetAccount.name,
      participantIds: [active.id, targetAccount.id],
      participants: [toParticipant(active), toParticipant(targetAccount)],
      unreadByUser: { [active.id]: 0, [targetAccount.id]: 0 },
      unreadByRole: { citizen: 0, ngo: 0 },
      messages: [],
    }
    setState((prev) => ({
      ...prev,
      messageThreads: [newThread, ...prev.messageThreads],
    }))
    if (isSupabaseConfigured) {
      void supabaseUpsertThread(newThread)
    }
    return threadId
  }

  const openOrCreateProposalThread = (proposalId: string): string => {
    const active = resolveActiveUser(state)
    const proposal = state.proposals.find((p) => p.id === proposalId)
    if (!proposal) return ''

    const targetAccount =
      active.role === 'citizen'
        ? state.accounts.find((a) => a.role === 'ngo')
        : state.accounts.find((a) => a.id === proposal.authorId) ??
          state.accounts.find((a) => a.role === 'citizen')

    if (targetAccount && targetAccount.id !== active.id) {
      return openOrCreateDirectThread(targetAccount.id, proposalId)
    }

    const existing = state.messageThreads.find(
      (t) => t.proposalId === proposalId && t.participantIds?.includes(active.id),
    )
    if (existing) return existing.id

    const threadId = `msg-thread-${proposalId}-${active.id}`
    const fallbackTargetId = proposal.authorId || 'user-ngo-meera'
    const newThread: MessageThread = {
      id: threadId,
      title: proposal.title,
      proposalId: proposal.id,
      ward: proposal.ward,
      citizenName: proposal.authorName,
      ngoName: active.role === 'ngo' ? active.organization : DEMO_USERS.ngo.organization,
      participantIds: [active.id, fallbackTargetId],
      participants: [
        toParticipant(active),
        {
          id: fallbackTargetId,
          name: proposal.authorName,
          role: proposal.authorRole,
          avatarInitials: proposal.authorName
            .split(/\s+/)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('')
            .slice(0, 2) || 'CT',
          accentBg: 'bg-emerald-800 text-white',
        },
      ],
      unreadByUser: { [active.id]: 0, [fallbackTargetId]: 0 },
      unreadByRole: { citizen: 0, ngo: 0 },
      messages: [],
    }
    setState((prev) => ({
      ...prev,
      messageThreads: [newThread, ...prev.messageThreads],
    }))
    if (isSupabaseConfigured) {
      void supabaseUpsertThread(newThread)
    }
    return threadId
  }

  const createSocialPost = (input: CreateSocialPostInput): string => {
    const id = `social-${Date.now()}`
    const author = resolveActiveUser(state)
    const newPost: SocialPost = {
      id,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBadge: author.verifiedLabel,
      authorWard: author.ward,
      authorInitials: author.avatarInitials,
      authorAccentBg: author.accentBg,
      mediaType: input.mediaType,
      caption: input.caption.trim(),
      mediaUrl: input.mediaUrl,
      messageTheme: input.messageTheme,
      location: input.location?.trim() || undefined,
      tags: input.tags ?? [],
      createdAt: new Date().toISOString(),
      likes: 0,
      likedByMe: false,
      reposts: 0,
      repostedByMe: false,
      bookmarkedByMe: false,
      comments: [],
    }
    setState((prev) => ({
      ...prev,
      socialPosts: [newPost, ...prev.socialPosts],
    }))
    if (isSupabaseConfigured) {
      void (async () => {
        const uploadedUrl = newPost.mediaUrl
          ? await uploadMediaToSupabase(newPost.mediaUrl, 'posts', author.id)
          : undefined
        const syncedPost: SocialPost = { ...newPost, mediaUrl: uploadedUrl }
        if (uploadedUrl !== newPost.mediaUrl) {
          setState((prev) => ({
            ...prev,
            socialPosts: prev.socialPosts.map((p) =>
              p.id === id ? syncedPost : p,
            ),
          }))
        }
        await supabaseUpsertSocialPost(syncedPost)
      })()
    }
    showToast('Post shared!')
    return id
  }

  const toggleSocialLike = (postId: string) => {
    setState((prev) => {
      const actor = resolveActiveUser(prev)
      let nextLiked = false
      let postAuthorId = ''
      let postCaption = ''
      const socialPosts = prev.socialPosts.map((p) => {
        if (p.id !== postId) return p
        nextLiked = !p.likedByMe
        postAuthorId = p.authorId
        postCaption = p.caption
        return {
          ...p,
          likedByMe: nextLiked,
          likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
        }
      })
      const shouldNotify =
        nextLiked && Boolean(postAuthorId) && postAuthorId !== actor.id
      const snippet =
        postCaption.length > 48 ? `${postCaption.slice(0, 45)}...` : postCaption
      return {
        ...prev,
        socialPosts,
        notifications: shouldNotify
          ? pushNotification(prev, {
              title: 'Post Liked',
              message: `${actor.name} liked your post "${snippet}".`,
              type: 'like',
              linkTo: '/posts',
              recipientUserId: postAuthorId,
            })
          : prev.notifications,
      }
    })
    if (isSupabaseConfigured) {
      const target = state.socialPosts.find((p) => p.id === postId)
      if (target) {
        const nextLiked = !target.likedByMe
        const nextCount = Math.max(0, target.likes + (nextLiked ? 1 : -1))
        void supabaseToggleArrayFlag(
          'social_posts',
          postId,
          'liked_by_users',
          currentUser.id,
          nextLiked,
          'likes',
          nextCount,
        )
      }
    }
  }

  const toggleSocialRepost = (postId: string) => {
    let nextReposted = false
    setState((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.map((p) => {
        if (p.id !== postId) return p
        nextReposted = !p.repostedByMe
        return {
          ...p,
          repostedByMe: nextReposted,
          reposts: Math.max(0, (p.reposts ?? 0) + (nextReposted ? 1 : -1)),
        }
      }),
    }))
    if (isSupabaseConfigured) {
      const target = state.socialPosts.find((p) => p.id === postId)
      if (target) {
        const nextCount = Math.max(0, (target.reposts ?? 0) + (nextReposted ? 1 : -1))
        void supabaseToggleArrayFlag(
          'social_posts',
          postId,
          'reposted_by_users',
          currentUser.id,
          nextReposted,
          'reposts',
          nextCount,
        )
      }
    }
    if (nextReposted) showToast('Reposted to your feed!')
  }

  const toggleSocialBookmark = (postId: string) => {
    setState((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.map((p) =>
        p.id === postId ? { ...p, bookmarkedByMe: !p.bookmarkedByMe } : p,
      ),
    }))
    if (isSupabaseConfigured) {
      const target = state.socialPosts.find((p) => p.id === postId)
      if (target) {
        void supabaseToggleArrayFlag(
          'social_posts',
          postId,
          'bookmarked_by_users',
          currentUser.id,
          !target.bookmarkedByMe,
        )
      }
    }
  }

  const addSocialComment = (postId: string, content: string) => {
    const clean = content.trim()
    if (!clean) return
    const user = resolveActiveUser(state)
    setState((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.map((p) =>
        p.id === postId
          ? { ...p, comments: appendComment(p.comments, user, clean) }
          : p,
      ),
    }))
    if (isSupabaseConfigured) {
      const target = state.socialPosts.find((p) => p.id === postId)
      if (target) {
        void supabaseUpsertSocialPost({
          ...target,
          comments: appendComment(target.comments, user, clean),
        })
      }
    }
  }

  const deleteSocialPost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.filter((p) => p.id !== postId),
    }))
    if (isSupabaseConfigured) {
      void supabaseDeleteSocialPost(postId)
    }
    showToast('Post removed.', 'navy')
  }

  const myNotifications = useMemo(() => {
    if (!state.isAuthenticated) return []
    return state.notifications.filter((n) =>
      isNotificationForUser(n, currentUser.id, currentUser.role),
    )
  }, [state.isAuthenticated, state.notifications, currentUser.id, currentUser.role])

  const unreadNotificationsCount = useMemo(
    () => myNotifications.filter((n) => !n.read).length,
    [myNotifications],
  )

  const myMessageThreads = useMemo(() => {
    if (!state.isAuthenticated) return []
    return state.messageThreads.filter((t) =>
      Array.isArray(t.participantIds)
        ? t.participantIds.includes(currentUser.id)
        : false,
    )
  }, [state.isAuthenticated, state.messageThreads, currentUser.id])

  const unreadMessagesCount = useMemo(
    () =>
      myMessageThreads.reduce(
        (sum, t) =>
          sum +
          (t.unreadByUser
            ? (t.unreadByUser[currentUser.id] ?? 0)
            : (t.unreadByRole[state.currentRole] ?? 0)),
        0,
      ),
    [myMessageThreads, currentUser.id, state.currentRole],
  )

  return (
    <CivicContext.Provider
      value={{
        state,
        currentUser,
        isSupabaseConnected: isSupabaseConfigured,
        myNotifications,
        myMessageThreads,
        toast,
        unreadNotificationsCount,
        unreadMessagesCount,
        showToast,
        signIn,
        signUp,
        signOut,
        updateProfile,
        createProposal,
        updateOwnProposal,
        deleteOwnProposal,
        toggleProposalLike,
        toggleProposalStar,
        toggleProposalBookmark,
        addProposalComment,
        createFeedPost,
        toggleFeedLike,
        toggleFeedStar,
        toggleFeedBookmark,
        addFeedComment,
        reportFeedPost,
        advanceProposalStage,
        toggleNgoSupport,
        takeProposal,
        updateNgoWork,
        releaseProposal,
        submitNgoAssessment,
        markNotificationRead,
        markAllNotificationsRead,
        sendDirectMessage,
        markThreadRead,
        openOrCreateDirectThread,
        openOrCreateProposalThread,
        createSocialPost,
        toggleSocialLike,
        toggleSocialRepost,
        toggleSocialBookmark,
        addSocialComment,
        deleteSocialPost,
      }}
    >
      {children}
    </CivicContext.Provider>
  )
}

export function useCivic() {
  const ctx = useContext(CivicContext)
  if (!ctx) {
    throw new Error('useCivic must be used inside CivicProvider')
  }
  return ctx
}
