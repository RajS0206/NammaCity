export type UserRole = 'citizen' | 'ngo'

export type PlaceCategory =
  | 'Parks & Green Spaces'
  | 'Lakes & Waterfronts'
  | 'Roads & Footpaths'
  | 'Playgrounds & Youth Zones'
  | 'Lighting & Safety'
  | 'Community Plazas'

export const PROJECT_STAGES = [
  'Submitted',
  'Under Verification',
  'Community Review',
  'Forwarded to Authority',
  'Under Evaluation',
  'Approved',
  'Awaiting Funding',
  'Ready for Implementation',
  'In Progress',
  'Completed',
] as const

export type ProjectStage = (typeof PROJECT_STAGES)[number]
export type ProposalStatus = ProjectStage | 'Rejected'

export interface DemoUser {
  id: string
  name: string
  role: UserRole
  badgeLabel: string
  verifiedLabel: string
  ward: string
  organization: string
  bio: string
  avatarInitials: string
  avatarUrl?: string
  accentBg: string
  highlights: string[]
}

export interface AuthAccount extends DemoUser {
  email: string
  password: string
}

export interface StatusEvent {
  stage: ProposalStatus
  date: string
  actor: string
  actorRole: UserRole | 'system'
  note: string
  isSimulated: true
}

export interface CommentReply {
  id: string
  authorId: string
  authorName: string
  authorRole: UserRole
  authorBadge: string
  content: string
  createdAt: string
}

export interface CommentItem {
  id: string
  authorId: string
  authorName: string
  authorRole: UserRole
  authorBadge: string
  content: string
  createdAt: string
  replies: CommentReply[]
}

export interface OfficialResponse {
  responderName: string
  department: string
  decision: 'Approved' | 'Rejected' | 'Under Evaluation' | 'Forwarded'
  reasonOrSummary: string
  respondedAt: string
  isSimulated: true
}

export type NGORecommendation =
  | 'Recommended'
  | 'Needs Ecological Revision'
  | 'Not Feasible'

export type NGOWorkStatus =
  | 'Open'
  | 'Accepted'
  | 'Planning'
  | 'In Progress'
  | 'Completed'

export interface NGOAssessment {
  id: string
  ngoName: string
  assessorName: string
  ecologicalScore: number
  communityImpactScore: number
  recommendation?: NGORecommendation
  feasibilitySummary: string
  createdAt: string
}

export interface ProposalAddress {
  streetAddress: string
  landmark?: string
  ward: string
  city: string
  state: string
  pincode: string
  latitude?: number
  longitude?: number
}

export interface Proposal {
  id: string
  title: string
  problemDescription: string
  suggestedImprovements: string
  expectedBenefit: string
  category: PlaceCategory
  placeId?: string
  locationName: string
  ward: string
  address?: ProposalAddress
  beforeImage: string
  beforeImages?: string[]
  afterImage?: string
  afterImages?: string[]
  aiConceptNote?: string
  authorId: string
  authorName: string
  authorRole: UserRole
  authorBadge: string
  createdAt: string
  likes: number
  starredCount: number
  likedByMe: boolean
  starredByMe: boolean
  bookmarkedByMe: boolean
  stage: ProposalStatus
  assignedDepartment?: string
  officialResponse?: OfficialResponse
  ngoSupported: boolean
  assignedNgoId?: string
  assignedNgoName?: string
  assignedNgoLead?: string
  ngoWorkStatus?: NGOWorkStatus
  ngoProgressNote?: string
  ngoTargetDate?: string
  ngoAssessments: NGOAssessment[]
  timeline: StatusEvent[]
  comments: CommentItem[]
  estimatedBudgetDemo: string
  tags: string[]
}

export interface FeedPost {
  id: string
  proposalId?: string
  authorId: string
  authorName: string
  authorRole: UserRole
  authorBadge: string
  authorWard: string
  authorBio: string
  category: PlaceCategory
  locationName: string
  ward: string
  address?: ProposalAddress
  title: string
  content: string
  image?: string
  createdAt: string
  likes: number
  stars: number
  likedByMe: boolean
  starredByMe: boolean
  bookmarkedByMe: boolean
  reportedByMe?: boolean
  reportReason?: string
  comments: CommentItem[]
  tags: string[]
}

export interface DirectMessage {
  id: string
  senderId?: string
  senderRole: UserRole
  senderName: string
  text: string
  createdAt: string
}

export interface ThreadParticipant {
  id: string
  name: string
  role: UserRole
  organization?: string
  avatarInitials: string
  avatarUrl?: string
  accentBg: string
}

export interface MessageThread {
  id: string
  title: string
  proposalId?: string
  ward: string
  citizenName: string
  ngoName: string
  participantIds?: string[]
  participants?: ThreadParticipant[]
  unreadByUser?: Record<string, number>
  unreadByRole: Record<UserRole, number>
  messages: DirectMessage[]
}

export interface DemoNotification {
  id: string
  title: string
  message: string
  type: 'like' | 'star' | 'ngo'
  timestamp: string
  read: boolean
  linkTo: string
  recipientUserId?: string
  recipientRole?: UserRole
}

export type SocialMediaType = 'message' | 'photo' | 'video'

export type MessageCardTheme = 'emerald' | 'amber' | 'slate' | 'clean'

export interface SocialPost {
  id: string
  authorId: string
  authorName: string
  authorRole: UserRole
  authorBadge: string
  authorWard: string
  authorInitials: string
  authorAccentBg: string
  mediaType: SocialMediaType
  caption: string
  mediaUrl?: string
  messageTheme?: MessageCardTheme
  location?: string
  tags: string[]
  createdAt: string
  likes: number
  likedByMe: boolean
  reposts?: number
  repostedByMe?: boolean
  bookmarkedByMe: boolean
  comments: CommentItem[]
}

export interface CivicStoreState {
  isAuthenticated: boolean
  activeUserId: string
  currentRole: UserRole
  accounts: AuthAccount[]
  proposals: Proposal[]
  feedPosts: FeedPost[]
  socialPosts: SocialPost[]
  notifications: DemoNotification[]
  messageThreads: MessageThread[]
}
