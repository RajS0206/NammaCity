import type { User } from '@supabase/supabase-js'
import type {
  AuthAccount,
  CommentItem,
  DemoNotification,
  FeedPost,
  MessageThread,
  NGOAssessment,
  Proposal,
  ProposalAddress,
  SocialPost,
  StatusEvent,
  ThreadParticipant,
  UserRole,
} from '../types/civic'
import { supabase } from './supabaseClient'

interface ProfileRow {
  id: string
  email: string
  name: string
  role: UserRole
  badge_label: string
  verified_label: string
  ward: string
  organization: string
  bio: string
  avatar_initials: string
  avatar_url?: string | null
  accent_bg: string
  highlights: string[]
}

interface ProposalRow {
  id: string
  title: string
  problem_description: string
  suggested_improvements: string
  expected_benefit: string
  category: Proposal['category']
  place_id: string | null
  location_name: string
  ward: string
  address: ProposalAddress | null
  before_image: string
  before_images: string[]
  after_image: string | null
  after_images: string[]
  ai_concept_note: string | null
  author_id: string
  author_name: string
  author_role: UserRole
  author_badge: string
  created_at: string
  likes: number
  starred_count: number
  liked_by_users: string[]
  starred_by_users: string[]
  bookmarked_by_users: string[]
  stage: Proposal['stage']
  ngo_supported: boolean
  assigned_ngo_id: string | null
  assigned_ngo_name: string | null
  assigned_ngo_lead: string | null
  ngo_work_status: Proposal['ngoWorkStatus']
  ngo_progress_note: string | null
  ngo_target_date: string | null
  ngo_assessments: NGOAssessment[]
  timeline: StatusEvent[]
  comments: CommentItem[]
  estimated_budget_demo: string
  tags: string[]
}

interface FeedPostRow {
  id: string
  proposal_id: string | null
  author_id: string
  author_name: string
  author_role: UserRole
  author_badge: string
  author_ward: string
  author_bio: string
  category: FeedPost['category']
  location_name: string
  ward: string
  address: ProposalAddress | null
  title: string
  content: string
  image: string | null
  created_at: string
  likes: number
  stars: number
  liked_by_users: string[]
  starred_by_users: string[]
  bookmarked_by_users: string[]
  reported_by_users: string[]
  report_reason: string | null
  comments: CommentItem[]
  tags: string[]
}

interface SocialPostRow {
  id: string
  author_id: string
  author_name: string
  author_role: UserRole
  author_badge: string
  author_ward: string
  author_initials: string
  author_accent_bg: string
  media_type: SocialPost['mediaType']
  caption: string
  media_url: string | null
  location: string | null
  tags: string[]
  created_at: string
  likes: number
  reposts: number
  liked_by_users: string[]
  reposted_by_users: string[]
  bookmarked_by_users: string[]
  comments: CommentItem[]
}

interface NotificationRow {
  id: string
  title: string
  message: string
  type: DemoNotification['type']
  timestamp: string
  read: boolean
  link_to: string
  recipient_user_id: string | null
  recipient_role: UserRole | null
}

interface MessageThreadRow {
  id: string
  title: string
  proposal_id: string | null
  ward: string
  citizen_name: string
  ngo_name: string
  participant_ids: string[]
  participants: ThreadParticipant[]
  unread_by_user: Record<string, number>
  unread_by_role: Record<UserRole, number>
  messages: MessageThread['messages']
}

function mapProfile(row: ProfileRow): AuthAccount {
  return {
    id: row.id,
    email: row.email,
    password: '',
    name: row.name,
    role: row.role,
    badgeLabel: row.badge_label,
    verifiedLabel: row.verified_label,
    ward: row.ward,
    organization: row.organization,
    bio: row.bio,
    avatarInitials: row.avatar_initials,
    avatarUrl: row.avatar_url ?? undefined,
    accentBg: row.accent_bg,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
  }
}

function mapProposal(row: ProposalRow, currentUserId: string): Proposal {
  const likedUsers = Array.isArray(row.liked_by_users) ? row.liked_by_users : []
  const starredUsers = Array.isArray(row.starred_by_users) ? row.starred_by_users : []
  const bookmarkedUsers = Array.isArray(row.bookmarked_by_users)
    ? row.bookmarked_by_users
    : []

  return {
    id: row.id,
    title: row.title,
    problemDescription: row.problem_description,
    suggestedImprovements: row.suggested_improvements,
    expectedBenefit: row.expected_benefit,
    category: row.category,
    placeId: row.place_id ?? undefined,
    locationName: row.location_name,
    ward: row.ward,
    address: row.address ?? undefined,
    beforeImage: row.before_image,
    beforeImages: Array.isArray(row.before_images) ? row.before_images : [row.before_image],
    afterImage: row.after_image ?? undefined,
    afterImages: Array.isArray(row.after_images) ? row.after_images : undefined,
    aiConceptNote: row.ai_concept_note ?? undefined,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorBadge: row.author_badge,
    createdAt: row.created_at,
    likes: row.likes,
    starredCount: row.starred_count,
    likedByMe: Boolean(currentUserId && likedUsers.includes(currentUserId)),
    starredByMe: Boolean(currentUserId && starredUsers.includes(currentUserId)),
    bookmarkedByMe: Boolean(currentUserId && bookmarkedUsers.includes(currentUserId)),
    stage: row.stage,
    ngoSupported: row.ngo_supported,
    assignedNgoId: row.assigned_ngo_id ?? undefined,
    assignedNgoName: row.assigned_ngo_name ?? undefined,
    assignedNgoLead: row.assigned_ngo_lead ?? undefined,
    ngoWorkStatus: row.ngo_work_status ?? 'Open',
    ngoProgressNote: row.ngo_progress_note ?? undefined,
    ngoTargetDate: row.ngo_target_date ?? undefined,
    ngoAssessments: Array.isArray(row.ngo_assessments) ? row.ngo_assessments : [],
    timeline: Array.isArray(row.timeline) ? row.timeline : [],
    comments: Array.isArray(row.comments) ? row.comments : [],
    estimatedBudgetDemo: row.estimated_budget_demo,
    tags: Array.isArray(row.tags) ? row.tags : [],
  }
}

function mapFeedPost(row: FeedPostRow, currentUserId: string): FeedPost {
  const likedUsers = Array.isArray(row.liked_by_users) ? row.liked_by_users : []
  const starredUsers = Array.isArray(row.starred_by_users) ? row.starred_by_users : []
  const bookmarkedUsers = Array.isArray(row.bookmarked_by_users)
    ? row.bookmarked_by_users
    : []
  const reportedUsers = Array.isArray(row.reported_by_users)
    ? row.reported_by_users
    : []

  return {
    id: row.id,
    proposalId: row.proposal_id ?? undefined,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorBadge: row.author_badge,
    authorWard: row.author_ward,
    authorBio: row.author_bio,
    category: row.category,
    locationName: row.location_name,
    ward: row.ward,
    address: row.address ?? undefined,
    title: row.title,
    content: row.content,
    image: row.image ?? undefined,
    createdAt: row.created_at,
    likes: row.likes,
    stars: row.stars,
    likedByMe: Boolean(currentUserId && likedUsers.includes(currentUserId)),
    starredByMe: Boolean(currentUserId && starredUsers.includes(currentUserId)),
    bookmarkedByMe: Boolean(currentUserId && bookmarkedUsers.includes(currentUserId)),
    reportedByMe: Boolean(currentUserId && reportedUsers.includes(currentUserId)),
    reportReason: row.report_reason ?? undefined,
    comments: Array.isArray(row.comments) ? row.comments : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
  }
}

function mapSocialPost(row: SocialPostRow, currentUserId: string): SocialPost {
  const likedUsers = Array.isArray(row.liked_by_users) ? row.liked_by_users : []
  const repostedUsers = Array.isArray(row.reposted_by_users)
    ? row.reposted_by_users
    : []
  const bookmarkedUsers = Array.isArray(row.bookmarked_by_users)
    ? row.bookmarked_by_users
    : []

  return {
    id: row.id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorBadge: row.author_badge,
    authorWard: row.author_ward,
    authorInitials: row.author_initials,
    authorAccentBg: row.author_accent_bg,
    mediaType: row.media_type,
    caption: row.caption,
    mediaUrl: row.media_url ?? undefined,
    location: row.location ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    createdAt: row.created_at,
    likes: row.likes,
    likedByMe: Boolean(currentUserId && likedUsers.includes(currentUserId)),
    reposts: row.reposts,
    repostedByMe: Boolean(currentUserId && repostedUsers.includes(currentUserId)),
    bookmarkedByMe: Boolean(currentUserId && bookmarkedUsers.includes(currentUserId)),
    comments: Array.isArray(row.comments) ? row.comments : [],
  }
}

function mapNotification(row: NotificationRow): DemoNotification {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    timestamp: row.timestamp,
    read: row.read,
    linkTo: row.link_to,
    recipientUserId: row.recipient_user_id ?? undefined,
    recipientRole: row.recipient_role ?? undefined,
  }
}

function mapThread(row: MessageThreadRow): MessageThread {
  return {
    id: row.id,
    title: row.title,
    proposalId: row.proposal_id ?? undefined,
    ward: row.ward,
    citizenName: row.citizen_name,
    ngoName: row.ngo_name,
    participantIds: Array.isArray(row.participant_ids) ? row.participant_ids : [],
    participants: Array.isArray(row.participants) ? row.participants : [],
    unreadByUser: row.unread_by_user ?? {},
    unreadByRole: row.unread_by_role ?? { citizen: 0, ngo: 0 },
    messages: Array.isArray(row.messages) ? row.messages : [],
  }
}

export async function uploadMediaToSupabase(
  sourceUrl: string,
  folder: 'proposals' | 'posts' | 'feed' | 'avatars',
  userId: string,
): Promise<string> {
  if (!supabase) return sourceUrl
  if (!sourceUrl.startsWith('data:') && !sourceUrl.startsWith('blob:')) {
    return sourceUrl
  }

  try {
    const res = await fetch(sourceUrl)
    const blob = await res.blob()
    const mime = blob.type || 'image/jpeg'
    const ext = mime.split('/')[1]?.replace('jpeg', 'jpg') || 'bin'
    const path = `${folder}/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`

    const { error } = await supabase.storage
      .from('civic-media')
      .upload(path, blob, { contentType: mime, upsert: false })

    if (error) return sourceUrl
    const { data } = supabase.storage.from('civic-media').getPublicUrl(path)
    return data.publicUrl || sourceUrl
  } catch {
    return sourceUrl
  }
}

export async function fetchRemoteSnapshot(currentUserId: string) {
  if (!supabase) return null

  const [profilesRes, proposalsRes, feedRes, socialRes, notifsRes, threadsRes] =
    await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('proposals').select('*').order('created_at', { ascending: false }),
      supabase.from('feed_posts').select('*').order('created_at', { ascending: false }),
      supabase.from('social_posts').select('*').order('created_at', { ascending: false }),
      supabase.from('notifications').select('*').order('timestamp', { ascending: false }),
      supabase
        .from('message_threads')
        .select('*')
        .order('updated_at', { ascending: false }),
    ])

  return {
    accounts: ((profilesRes.data ?? []) as ProfileRow[]).map(mapProfile),
    proposals: ((proposalsRes.data ?? []) as ProposalRow[]).map((r) =>
      mapProposal(r, currentUserId),
    ),
    feedPosts: ((feedRes.data ?? []) as FeedPostRow[]).map((r) =>
      mapFeedPost(r, currentUserId),
    ),
    socialPosts: ((socialRes.data ?? []) as SocialPostRow[]).map((r) =>
      mapSocialPost(r, currentUserId),
    ),
    notifications: ((notifsRes.data ?? []) as NotificationRow[]).map(
      mapNotification,
    ),
    messageThreads: ((threadsRes.data ?? []) as MessageThreadRow[]).map(mapThread),
  }
}

export async function ensureProfileForUser(
  user: User,
  fallbackRole?: UserRole,
  overrideMeta?: {
    role: UserRole
    name: string
    ward: string
    organization?: string
    bio?: string
  },
): Promise<{ ok: true; account: AuthAccount } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' }

  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (fetchError) {
    return { ok: false, error: fetchError.message }
  }
  if (existing) {
    return { ok: true, account: mapProfile(existing as ProfileRow) }
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const rawRole =
    overrideMeta?.role ??
    (meta.role === 'ngo' || meta.role === 'citizen'
      ? (meta.role as UserRole)
      : fallbackRole ?? 'citizen')
  const email = user.email ?? ''
  const rawName =
    overrideMeta?.name ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    email.split('@')[0] ||
    'Civic Member'
  const initials =
    rawName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2) || 'NC'
  const isNgo = rawRole === 'ngo'

  const insertRow: ProfileRow = {
    id: user.id,
    email,
    name: rawName,
    role: rawRole,
    badge_label: isNgo ? 'NGO Ecological Partner' : 'Citizen Advocate',
    verified_label: isNgo ? 'Partner NGO' : 'Verified Resident',
    ward:
      overrideMeta?.ward ||
      (typeof meta.ward === 'string' && meta.ward.trim()) ||
      'Bengaluru',
    organization:
      overrideMeta?.organization ??
      (typeof meta.organization === 'string' ? meta.organization : ''),
    bio:
      overrideMeta?.bio ?? (typeof meta.bio === 'string' ? meta.bio : ''),
    avatar_initials: initials,
    accent_bg: isNgo
      ? 'bg-teal-900 text-emerald-100'
      : 'bg-emerald-800 text-white',
    highlights: isNgo
      ? ['Partner NGO Member', 'Ecological & Impact Reviewer']
      : ['Bengaluru Community Contributor'],
  }

  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .upsert(insertRow, { onConflict: 'id' })
    .select('*')
    .single()

  if (insertError || !inserted) {
    return {
      ok: false,
      error: insertError?.message || 'Could not initialize user profile.',
    }
  }

  return { ok: true, account: mapProfile(inserted as ProfileRow) }
}

export async function supabaseSignIn(
  email: string,
  password: string,
  expectedRole?: UserRole,
): Promise<
  { ok: true; account: AuthAccount } | { ok: false; error: string }
> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Sign in failed.' }
  }

  const profileRes = await ensureProfileForUser(data.user, expectedRole)
  if (!profileRes.ok) {
    return profileRes
  }

  const account = profileRes.account
  if (expectedRole && account.role !== expectedRole) {
    await supabase.auth.signOut()
    return {
      ok: false,
      error: `This email belongs to a ${account.role === 'ngo' ? 'Partner NGO' : 'Citizen'} account. Please select that tab.`,
    }
  }

  return { ok: true, account }
}

export async function supabaseSignUp(input: {
  role: UserRole
  name: string
  email: string
  password: string
  ward: string
  organization?: string
  bio?: string
}): Promise<
  | { ok: true; account?: AuthAccount; needsEmailConfirmation?: boolean }
  | { ok: false; error: string }
> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      data: {
        role: input.role,
        name: input.name.trim(),
        ward: input.ward.trim(),
        organization: input.organization?.trim() || '',
        bio: input.bio?.trim() || '',
      },
    },
  })

  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Sign up failed.' }
  }

  if (!data.session) {
    return { ok: true, needsEmailConfirmation: true }
  }

  const profileRes = await ensureProfileForUser(data.user, input.role, {
    role: input.role,
    name: input.name.trim(),
    ward: input.ward.trim(),
    organization: input.organization?.trim(),
    bio: input.bio?.trim(),
  })
  if (!profileRes.ok) {
    return profileRes
  }

  return {
    ok: true,
    account: profileRes.account,
  }
}

export async function supabaseSignOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function supabaseUpdateProfile(
  userId: string,
  patch: {
    name: string
    ward: string
    organization: string
    bio: string
    avatarInitials: string
    avatarUrl?: string
  },
) {
  if (!supabase) return ''
  let finalAvatarUrl = patch.avatarUrl
  if (
    finalAvatarUrl &&
    (finalAvatarUrl.startsWith('data:') || finalAvatarUrl.startsWith('blob:'))
  ) {
    finalAvatarUrl = await uploadMediaToSupabase(finalAvatarUrl, 'avatars', userId)
  }

  const basePayload = {
    name: patch.name,
    ward: patch.ward,
    organization: patch.organization,
    bio: patch.bio,
    avatar_initials: patch.avatarInitials,
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      ...basePayload,
      avatar_url: finalAvatarUrl ?? null,
    })
    .eq('id', userId)

  if (error) {
    await supabase.from('profiles').update(basePayload).eq('id', userId)
  }
  return finalAvatarUrl ?? ''
}

export async function supabaseUpsertProposal(
  p: Proposal,
  engagement?: {
    likedByUsers?: string[]
    starredByUsers?: string[]
    bookmarkedByUsers?: string[]
  },
) {
  if (!supabase) return
  await supabase.from('proposals').upsert({
    id: p.id,
    title: p.title,
    problem_description: p.problemDescription,
    suggested_improvements: p.suggestedImprovements,
    expected_benefit: p.expectedBenefit,
    category: p.category,
    place_id: p.placeId ?? null,
    location_name: p.locationName,
    ward: p.ward,
    address: p.address ?? null,
    before_image: p.beforeImage,
    before_images: p.beforeImages ?? [p.beforeImage],
    after_image: p.afterImage ?? null,
    after_images: p.afterImages ?? (p.afterImage ? [p.afterImage] : []),
    ai_concept_note: p.aiConceptNote ?? null,
    author_id: p.authorId,
    author_name: p.authorName,
    author_role: p.authorRole,
    author_badge: p.authorBadge,
    created_at: p.createdAt,
    likes: p.likes,
    starred_count: p.starredCount,
    ...(engagement?.likedByUsers ? { liked_by_users: engagement.likedByUsers } : {}),
    ...(engagement?.starredByUsers ? { starred_by_users: engagement.starredByUsers } : {}),
    ...(engagement?.bookmarkedByUsers
      ? { bookmarked_by_users: engagement.bookmarkedByUsers }
      : {}),
    stage: p.stage,
    ngo_supported: p.ngoSupported,
    assigned_ngo_id: p.assignedNgoId ?? null,
    assigned_ngo_name: p.assignedNgoName ?? null,
    assigned_ngo_lead: p.assignedNgoLead ?? null,
    ngo_work_status: p.ngoWorkStatus ?? 'Open',
    ngo_progress_note: p.ngoProgressNote ?? null,
    ngo_target_date: p.ngoTargetDate ?? null,
    ngo_assessments: p.ngoAssessments,
    timeline: p.timeline,
    comments: p.comments,
    estimated_budget_demo: p.estimatedBudgetDemo,
    tags: p.tags,
  })
}

export async function supabaseDeleteProposal(id: string) {
  if (!supabase) return
  await supabase.from('proposals').delete().eq('id', id)
  await supabase.from('feed_posts').delete().eq('proposal_id', id)
}

export async function supabaseUpsertFeedPost(f: FeedPost) {
  if (!supabase) return
  await supabase.from('feed_posts').upsert({
    id: f.id,
    proposal_id: f.proposalId ?? null,
    author_id: f.authorId,
    author_name: f.authorName,
    author_role: f.authorRole,
    author_badge: f.authorBadge,
    author_ward: f.authorWard,
    author_bio: f.authorBio,
    category: f.category,
    location_name: f.locationName,
    ward: f.ward,
    address: f.address ?? null,
    title: f.title,
    content: f.content,
    image: f.image ?? null,
    created_at: f.createdAt,
    likes: f.likes,
    stars: f.stars,
    report_reason: f.reportReason ?? null,
    comments: f.comments,
    tags: f.tags,
  })
}

export async function supabaseToggleArrayFlag(
  table: 'proposals' | 'feed_posts' | 'social_posts',
  id: string,
  column: 'liked_by_users' | 'starred_by_users' | 'bookmarked_by_users' | 'reposted_by_users' | 'reported_by_users',
  userId: string,
  add: boolean,
  countColumn?: 'likes' | 'stars' | 'starred_count' | 'reposts',
  nextCount?: number,
) {
  if (!supabase) return
  const { data } = await supabase.from(table).select(column).eq('id', id).single()
  const row = (data as Record<string, unknown> | null) ?? {}
  const existing = Array.isArray(row[column]) ? (row[column] as string[]) : []
  const nextList = add
    ? Array.from(new Set([...existing, userId]))
    : existing.filter((u) => u !== userId)
  const patch: Record<string, unknown> = { [column]: nextList }
  if (countColumn && typeof nextCount === 'number') {
    patch[countColumn] = nextCount
  }
  await supabase.from(table).update(patch).eq('id', id)
}

export async function supabaseUpsertSocialPost(s: SocialPost) {
  if (!supabase) return
  await supabase.from('social_posts').upsert({
    id: s.id,
    author_id: s.authorId,
    author_name: s.authorName,
    author_role: s.authorRole,
    author_badge: s.authorBadge,
    author_ward: s.authorWard,
    author_initials: s.authorInitials,
    author_accent_bg: s.authorAccentBg,
    media_type: s.mediaType,
    caption: s.caption,
    media_url: s.mediaUrl ?? null,
    location: s.location ?? null,
    tags: s.tags,
    created_at: s.createdAt,
    likes: s.likes,
    reposts: s.reposts ?? 0,
    comments: s.comments,
  })
}

export async function supabaseDeleteSocialPost(id: string) {
  if (!supabase) return
  await supabase.from('social_posts').delete().eq('id', id)
}

export async function supabaseInsertNotification(n: DemoNotification) {
  if (!supabase) return
  await supabase.from('notifications').insert({
    id: n.id,
    title: n.title,
    message: n.message,
    type: n.type,
    timestamp: n.timestamp,
    read: n.read,
    link_to: n.linkTo,
    recipient_user_id: n.recipientUserId ?? null,
    recipient_role: n.recipientRole ?? null,
  })
}

export async function supabaseMarkNotificationRead(id: string) {
  if (!supabase) return
  await supabase.from('notifications').update({ read: true }).eq('id', id)
}

export async function supabaseMarkAllNotificationsRead(userId: string) {
  if (!supabase) return
  await supabase
    .from('notifications')
    .update({ read: true })
    .eq('recipient_user_id', userId)
}

export async function supabaseUpsertThread(t: MessageThread) {
  if (!supabase) return
  await supabase.from('message_threads').upsert({
    id: t.id,
    title: t.title,
    proposal_id: t.proposalId ?? null,
    ward: t.ward,
    citizen_name: t.citizenName,
    ngo_name: t.ngoName,
    participant_ids: t.participantIds ?? [],
    participants: t.participants ?? [],
    unread_by_user: t.unreadByUser ?? {},
    unread_by_role: t.unreadByRole,
    messages: t.messages,
    updated_at: new Date().toISOString(),
  })
}
