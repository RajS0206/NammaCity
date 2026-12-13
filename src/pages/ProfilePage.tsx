import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Camera,
  FileText,
  Heart,
  ImagePlus,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Pencil,
  PlusCircle,
  Repeat2,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AuthGateCard } from '../components/AuthGateCard'
import {
  NGOBackedBadge,
  RoleBadge,
  StageBadge,
} from '../components/DemoBadge'
import { useCivic } from '../context/CivicContext'
import type { DemoUser, Proposal } from '../types/civic'

type ProfileTab = 'saved' | 'submissions' | 'projects' | 'posts'

async function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read photo'))
        return
      }
      const img = new Image()
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(reader.result as string)
          return
        }
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.88))
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = reader.result
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

export function ProfilePage() {
  const { userId } = useParams<{ userId?: string }>()
  const navigate = useNavigate()
  const {
    state,
    currentUser,
    signOut,
    updateProfile,
    updateOwnProposal,
    deleteOwnProposal,
    deleteSocialPost,
    toggleProposalBookmark,
    openOrCreateDirectThread,
    showToast,
  } = useCivic()

  const isOwnProfile = !userId || userId === currentUser.id
  const matchedAccount = userId
    ? state.accounts.find((a) => a.id === userId)
    : undefined

  let viewedUser: DemoUser = currentUser
  if (!isOwnProfile && userId) {
    if (matchedAccount) {
      viewedUser = matchedAccount
    } else {
      const fromSocial = state.socialPosts.find((sp) => sp.authorId === userId)
      const fromFeed = state.feedPosts.find((fp) => fp.authorId === userId)
      const fromProp = state.proposals.find((p) => p.authorId === userId)
      if (fromSocial) {
        viewedUser = {
          id: fromSocial.authorId,
          name: fromSocial.authorName,
          role: fromSocial.authorRole,
          badgeLabel: fromSocial.authorRole === 'ngo' ? 'NGO Ecological Partner' : 'Citizen Advocate',
          verifiedLabel: fromSocial.authorBadge,
          ward: fromSocial.authorWard,
          organization: '',
          bio: fromFeed?.authorBio ?? '',
          avatarInitials: fromSocial.authorInitials,
          accentBg: fromSocial.authorAccentBg,
          highlights: [],
        }
      } else if (fromFeed) {
        viewedUser = {
          id: fromFeed.authorId,
          name: fromFeed.authorName,
          role: fromFeed.authorRole,
          badgeLabel: fromFeed.authorRole === 'ngo' ? 'NGO Ecological Partner' : 'Citizen Advocate',
          verifiedLabel: fromFeed.authorBadge,
          ward: fromFeed.authorWard,
          organization: '',
          bio: fromFeed.authorBio,
          avatarInitials:
            fromFeed.authorName
              .split(/\s+/)
              .map((n) => n[0]?.toUpperCase() ?? '')
              .join('')
              .slice(0, 2) || 'NC',
          accentBg:
            fromFeed.authorRole === 'ngo'
              ? 'bg-teal-900 text-emerald-100'
              : 'bg-emerald-800 text-white',
          highlights: [],
        }
      } else if (fromProp) {
        viewedUser = {
          id: fromProp.authorId,
          name: fromProp.authorName,
          role: fromProp.authorRole,
          badgeLabel: fromProp.authorRole === 'ngo' ? 'NGO Ecological Partner' : 'Citizen Advocate',
          verifiedLabel: fromProp.authorBadge,
          ward: fromProp.ward,
          organization: '',
          bio: '',
          avatarInitials:
            fromProp.authorName
              .split(/\s+/)
              .map((n) => n[0]?.toUpperCase() ?? '')
              .join('')
              .slice(0, 2) || 'NC',
          accentBg:
            fromProp.authorRole === 'ngo'
              ? 'bg-teal-900 text-emerald-100'
              : 'bg-emerald-800 text-white',
          highlights: [],
        }
      }
    }
  }

  const [tab, setTab] = useState<ProfileTab>(
    viewedUser.role === 'ngo' ? 'projects' : 'submissions',
  )

  // #1 Edit Profile Modal State
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileName, setProfileName] = useState(currentUser.name)
  const [profileWard, setProfileWard] = useState(currentUser.ward)
  const [profileOrg, setProfileOrg] = useState(currentUser.organization)
  const [profileBio, setProfileBio] = useState(currentUser.bio)
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(currentUser.avatarUrl ?? '')
  const [profileError, setProfileError] = useState('')

  // #2 Edit / Delete Proposal Modal State
  const [editingProposal, setEditingProposal] = useState<Proposal | null>(null)
  const [propTitle, setPropTitle] = useState('')
  const [propProblem, setPropProblem] = useState('')
  const [propSolution, setPropSolution] = useState('')
  const [propLocation, setPropLocation] = useState('')
  const [propStreet, setPropStreet] = useState('')
  const [propLandmark, setPropLandmark] = useState('')
  const [propWard, setPropWard] = useState('')
  const [propCity, setPropCity] = useState('Bengaluru')
  const [propStateName, setPropStateName] = useState('Karnataka')
  const [propPincode, setPropPincode] = useState('')
  const [propAfterImage, setPropAfterImage] = useState('')
  const [propError, setPropError] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const activeTab: ProfileTab =
    tab === 'saved' && isOwnProfile
      ? 'saved'
      : tab === 'posts'
        ? 'posts'
        : viewedUser.role === 'ngo'
          ? 'projects'
          : 'submissions'

  if (!state.isAuthenticated) {
    return (
      <AuthGateCard
        title="Sign in to view your Profile"
        description="Sign in or create a Citizen or Partner NGO account to view your profile, submissions, and saved proposals."
      />
    )
  }

  const activeAccount = state.accounts.find((a) => a.id === viewedUser.id)
  const savedProposals = state.proposals.filter((p) => p.bookmarkedByMe)
  const mySubmissions = state.proposals.filter(
    (p) => p.authorId === viewedUser.id,
  )
  const myTakenProjects = state.proposals.filter(
    (p) => p.assignedNgoId === viewedUser.id,
  )
  const myPosts = state.socialPosts.filter(
    (sp) => sp.authorId === viewedUser.id,
  )

  const handleQuickAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('Please choose a valid image file (JPG, PNG, or WebP).', 'amber')
      return
    }
    try {
      const dataUrl = await compressAvatarImage(file)
      if (editingProfile) {
        setProfileAvatarUrl(dataUrl)
      } else {
        updateProfile({
          name: currentUser.name,
          ward: currentUser.ward,
          organization: currentUser.organization,
          bio: currentUser.bio,
          avatarUrl: dataUrl,
        })
      }
    } catch {
      showToast('Could not process that image.', 'amber')
    }
  }

  const openEditProfile = () => {
    setProfileName(currentUser.name)
    setProfileWard(currentUser.ward)
    setProfileOrg(currentUser.organization)
    setProfileBio(currentUser.bio)
    setProfileAvatarUrl(currentUser.avatarUrl ?? '')
    setProfileError('')
    setEditingProfile(true)
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    if (profileName.trim().length < 2) {
      setProfileError('Please enter your full name.')
      return
    }
    if (profileWard.trim().length < 3) {
      setProfileError('Please enter your ward or locality.')
      return
    }
    updateProfile({
      name: profileName,
      ward: profileWard,
      organization: currentUser.role === 'ngo' ? profileOrg : '',
      bio: profileBio,
      avatarUrl: profileAvatarUrl || undefined,
    })
    setEditingProfile(false)
  }

  const openEditProposal = (p: Proposal) => {
    setEditingProposal(p)
    setPropTitle(p.title)
    setPropProblem(p.problemDescription)
    setPropSolution(p.suggestedImprovements)
    setPropLocation(p.locationName)
    setPropStreet(p.address?.streetAddress ?? p.locationName)
    setPropLandmark(p.address?.landmark ?? '')
    setPropWard(p.address?.ward ?? p.ward)
    setPropCity(p.address?.city ?? 'Bengaluru')
    setPropStateName(p.address?.state ?? 'Karnataka')
    setPropPincode(p.address?.pincode ?? '560038')
    setPropAfterImage(p.afterImage ?? '')
    setPropError('')
  }

  const handleAfterImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setPropAfterImage(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleSaveProposal = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProposal) return
    if (propTitle.trim().length < 8) {
      setPropError('Proposal title must be at least 8 characters.')
      return
    }
    if (propProblem.trim().length < 20) {
      setPropError('Problem description must be at least 20 characters.')
      return
    }
    if (propSolution.trim().length < 15) {
      setPropError('Suggested improvements must be at least 15 characters.')
      return
    }
    if (propLocation.trim().length < 4 || propStreet.trim().length < 5) {
      setPropError('Please enter a valid site name and street address.')
      return
    }
    if (!/^\d{6}$/.test(propPincode.trim())) {
      setPropError('Please enter a valid 6-digit PIN code.')
      return
    }

    updateOwnProposal(editingProposal.id, {
      title: propTitle,
      problemDescription: propProblem,
      suggestedImprovements: propSolution,
      locationName: propLocation,
      ward: propWard,
      address: {
        streetAddress: propStreet.trim(),
        landmark: propLandmark.trim() || undefined,
        ward: propWard.trim(),
        city: propCity.trim() || 'Bengaluru',
        state: propStateName.trim() || 'Karnataka',
        pincode: propPincode.trim(),
      },
      afterImage: propAfterImage || undefined,
    })
    setEditingProposal(null)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      {!isOwnProfile && (
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      )}

      {/* Professional Profile Header Card */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div
          className={`h-24 bg-gradient-to-r ${
            viewedUser.role === 'ngo'
              ? 'from-teal-950 via-teal-900 to-emerald-900'
              : 'from-emerald-950 via-emerald-900 to-slate-900'
          }`}
        />

        <div className="px-6 pb-6 sm:px-8 sm:pb-8">
          <div className="-mt-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="relative h-20 w-20 shrink-0">
                {viewedUser.avatarUrl ? (
                  <img
                    src={viewedUser.avatarUrl}
                    alt={viewedUser.name}
                    className="h-20 w-20 rounded-2xl object-cover shadow-md ring-4 ring-white"
                  />
                ) : (
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-bold shadow-md ring-4 ring-white ${viewedUser.accentBg}`}
                  >
                    {viewedUser.avatarInitials}
                  </div>
                )}
                {isOwnProfile && (
                  <label
                    title="Upload profile photo"
                    className="absolute -right-1.5 -bottom-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-emerald-900 text-white shadow-sm transition hover:bg-emerald-800"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQuickAvatarUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              <div className="pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <RoleBadge role={viewedUser.role} label={viewedUser.verifiedLabel} />
                </div>
                <h1 className="mt-2 font-serif text-3xl font-bold text-slate-950">
                  {viewedUser.name}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={openEditProfile}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800/30 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-950 transition hover:bg-emerald-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Profile
                  </button>

                  {viewedUser.role === 'ngo' ? (
                    <Link
                      to="/ngo"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800"
                    >
                      <Briefcase className="h-4 w-4" />
                      Open NGO Portal
                    </Link>
                  ) : (
                    <Link
                      to="/create"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                    >
                      <PlusCircle className="h-4 w-4" />
                      Create Proposal
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      signOut()
                      navigate('/login')
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const tid = openOrCreateDirectThread(viewedUser.id)
                    navigate(tid ? `/messages?thread=${tid}` : '/messages')
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                >
                  <MessageSquare className="h-4 w-4" />
                  Message
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Bio
              </p>
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="text-[11px] font-bold text-emerald-800 hover:underline"
                >
                  {viewedUser.bio ? 'Edit Bio' : '+ Add Bio'}
                </button>
              )}
            </div>
            {viewedUser.bio ? (
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-700">
                {viewedUser.bio}
              </p>
            ) : (
              <p className="mt-1 text-xs italic text-slate-500">
                {isOwnProfile
                  ? 'No bio added yet. Click "+ Add Bio" to share a short introduction.'
                  : 'No bio added yet.'}
              </p>
            )}
          </div>

          {/* Metadata & Highlights */}
          <div
            className={`mt-5 grid gap-4 border-t border-slate-100 pt-5 ${
              viewedUser.role === 'ngo'
                ? activeAccount?.email
                  ? 'sm:grid-cols-3'
                  : 'sm:grid-cols-2'
                : activeAccount?.email
                  ? 'sm:grid-cols-2'
                  : 'sm:grid-cols-1'
            }`}
          >
            {viewedUser.role === 'ngo' && (
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    Organization
                  </p>
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {viewedUser.organization || 'Partner NGO'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Ward / Locality
                </p>
                <p className="truncate text-xs font-semibold text-slate-900">
                  {viewedUser.ward}
                </p>
              </div>
            </div>

            {activeAccount?.email && (
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    Account Email
                  </p>
                  <p className="truncate font-mono text-xs font-semibold text-slate-900">
                    {activeAccount.email}
                  </p>
                </div>
              </div>
            )}
          </div>

          {viewedUser.highlights.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {viewedUser.highlights.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700"
                >
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  {h}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Role-Aware Profile Tabs */}
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {viewedUser.role === 'ngo' ? (
            <button
              type="button"
              onClick={() => setTab('projects')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'projects'
                  ? 'bg-teal-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Briefcase className="h-4 w-4" />
              {isOwnProfile ? 'My Taken Projects' : 'Taken Projects'} ({myTakenProjects.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTab('submissions')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'submissions'
                  ? 'bg-emerald-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileText className="h-4 w-4" />
              {isOwnProfile ? 'My Submissions' : 'Proposals'} ({mySubmissions.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setTab('posts')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'posts'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Camera className="h-4 w-4" />
            {isOwnProfile ? 'My Posts' : 'Posts'} ({myPosts.length})
          </button>

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'saved'
                  ? 'bg-emerald-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              Saved Proposals ({savedProposals.length})
            </button>
          )}
        </div>

        {/* My Taken Projects Tab (NGO) */}
        {activeTab === 'projects' && (
          <div className="grid gap-4 md:grid-cols-2">
            {myTakenProjects.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center md:col-span-2">
                <p className="text-sm text-slate-600">
                  {isOwnProfile
                    ? `No proposals taken by ${viewedUser.organization || viewedUser.name} yet. Visit the NGO Portal to claim a proposal and start work.`
                    : `No proposals taken by ${viewedUser.organization || viewedUser.name} yet.`}
                </p>
                {isOwnProfile && (
                  <Link
                    to="/ngo"
                    className="mt-3 inline-block rounded-xl bg-teal-900 px-4 py-2 text-xs font-bold text-white"
                  >
                    Open NGO Portal
                  </Link>
                )}
              </div>
            ) : (
              myTakenProjects.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-teal-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex gap-4">
                    <img
                      src={p.beforeImage}
                      alt={p.title}
                      className="h-24 w-28 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-teal-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                          {p.ngoWorkStatus ?? 'Accepted'}
                        </span>
                        <StageBadge stage={p.stage} />
                      </div>
                      <Link
                        to={`/proposals/${p.id}`}
                        className="mt-1.5 block line-clamp-1 text-sm font-bold text-slate-950 hover:text-teal-800"
                      >
                        {p.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {p.ward} · Proposed by {p.authorName}
                      </p>
                      {p.ngoProgressNote && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                          {p.ngoProgressNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold">
                    {isOwnProfile ? (
                      <Link
                        to="/ngo"
                        className="text-teal-800 hover:underline"
                      >
                        Manage in NGO Portal
                      </Link>
                    ) : (
                      <span className="text-slate-400">NGO Project</span>
                    )}
                    <Link
                      to={`/proposals/${p.id}`}
                      className="text-slate-700 hover:text-slate-950"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* #2 My Submissions Tab (with Edit & Delete) */}
        {activeTab === 'submissions' && (
          <div className="grid gap-4 md:grid-cols-2">
            {mySubmissions.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center md:col-span-2">
                <p className="text-sm text-slate-600">
                  No proposals submitted under {viewedUser.name} yet.
                </p>
                {isOwnProfile && (
                  <Link
                    to="/create"
                    className="mt-3 inline-block rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white"
                  >
                    Create Proposal
                  </Link>
                )}
              </div>
            ) : (
              mySubmissions.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex gap-4">
                    <img
                      src={p.beforeImage}
                      alt={p.title}
                      className="h-24 w-28 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {p.ngoSupported && <NGOBackedBadge />}
                        <StageBadge stage={p.stage} />
                      </div>
                      <Link
                        to={`/proposals/${p.id}`}
                        className="mt-1.5 block line-clamp-1 text-sm font-bold text-slate-950 hover:text-emerald-800"
                      >
                        {p.title}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {p.address?.streetAddress || p.locationName} · {p.ward}
                      </p>
                      <div className="mt-2 flex items-center gap-3 text-[11px] font-semibold text-slate-500">
                        <span className="inline-flex items-center gap-1 text-rose-600">
                          <Heart className="h-3.5 w-3.5" />
                          {p.likes}
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {p.starredCount}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    {isOwnProfile ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProposal(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>

                        {confirmDeleteId === p.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteOwnProposal(p.id)
                                setConfirmDeleteId(null)
                              }}
                              className="rounded-lg bg-rose-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-800"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-400">
                        Submitted Proposal
                      </span>
                    )}

                    <Link
                      to={`/proposals/${p.id}`}
                      className="text-xs font-bold text-emerald-800 hover:underline"
                    >
                      View &amp; Track →
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* My Posts Tab */}
        {activeTab === 'posts' && (
          <div className="grid gap-4 md:grid-cols-2">
            {myPosts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center md:col-span-2">
                <p className="text-sm text-slate-600">
                  {isOwnProfile
                    ? "You haven't shared any posts yet."
                    : `${viewedUser.name} hasn't shared any posts yet.`}
                </p>
                {isOwnProfile && (
                  <Link
                    to="/posts?tab=add"
                    className="mt-3 inline-block rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white"
                  >
                    Create a Post
                  </Link>
                )}
              </div>
            ) : (
              myPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 uppercase">
                        {post.mediaType === 'message' ? 'Message Post' : `${post.mediaType} Post`}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(post.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    {post.mediaUrl && post.mediaType === 'photo' && (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption.slice(0, 40)}
                        className="h-44 w-full rounded-xl object-cover"
                      />
                    )}
                    {post.mediaUrl && post.mediaType === 'video' && (
                      <video
                        src={post.mediaUrl}
                        controls
                        className="h-44 w-full rounded-xl bg-slate-950 object-cover"
                      />
                    )}

                    <p className="line-clamp-3 text-sm leading-relaxed text-slate-800">
                      {post.caption}
                    </p>

                    {post.location && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800">
                        <MapPin className="h-3 w-3" />
                        {post.location}
                      </p>
                    )}

                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5 text-rose-500" />
                        {post.likes}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Repeat2 className="h-3.5 w-3.5 text-emerald-700" />
                        {post.reposts}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5 text-slate-500" />
                        {post.comments.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to="/posts"
                        className="font-bold text-emerald-800 hover:underline"
                      >
                        View in Posts →
                      </Link>
                    {isOwnProfile && (
                      <button
                        type="button"
                        onClick={() => deleteSocialPost(post.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Saved Proposals Tab */}
        {activeTab === 'saved' && (
          <div className="grid gap-4 md:grid-cols-2">
            {savedProposals.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center md:col-span-2">
                <p className="text-sm text-slate-600">
                  No saved proposals yet. Bookmark any proposal on CivicFeed or Proposal Details!
                </p>
              </div>
            ) : (
              savedProposals.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-emerald-800">
                        {p.ward}
                      </span>
                      <StageBadge stage={p.stage} />
                    </div>
                    <Link
                      to={`/proposals/${p.id}`}
                      className="mt-2 block text-base font-bold text-slate-950 hover:text-emerald-800"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {p.problemDescription}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => toggleProposalBookmark(p.id)}
                      className="text-xs font-bold text-rose-700 hover:underline"
                    >
                      Remove Bookmark
                    </button>
                    <Link
                      to={`/proposals/${p.id}`}
                      className="text-xs font-bold text-emerald-800 hover:underline"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* #1 Edit Profile Modal */}
      {editingProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingProfile(false)}
        >
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-slate-950">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {profileError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {profileError}
              </p>
            )}

            {/* Profile Photo Upload */}
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              {profileAvatarUrl ? (
                <img
                  src={profileAvatarUrl}
                  alt={profileName || currentUser.name}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-xs"
                />
              ) : (
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold ${currentUser.accentBg}`}
                >
                  {currentUser.avatarInitials}
                </div>
              )}
              <div className="flex-1">
                <p className="text-xs font-bold text-slate-900">Profile Photo</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800">
                    <Camera className="h-3.5 w-3.5" />
                    {profileAvatarUrl ? 'Change Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQuickAvatarUpload}
                      className="hidden"
                    />
                  </label>
                  {profileAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setProfileAvatarUrl('')}
                      className="rounded-xl border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-800"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Ward / Locality *
                </label>
                <input
                  type="text"
                  value={profileWard}
                  onChange={(e) => setProfileWard(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-800"
                />
              </div>
            </div>

            {currentUser.role === 'ngo' && (
              <div>
                <label className="text-xs font-bold text-slate-700">
                  NGO / Trust Name
                </label>
                <input
                  type="text"
                  value={profileOrg}
                  onChange={(e) => setProfileOrg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-800"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700">Bio</label>
              <textarea
                rows={3}
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-900 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* #2 Edit Own Proposal Modal */}
      {editingProposal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingProposal(null)}
        >
          <form
            onSubmit={handleSaveProposal}
            onClick={(e) => e.stopPropagation()}
            className="my-8 w-full max-w-2xl space-y-4 rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-slate-950">
                Edit Proposal
              </h2>
              <button
                type="button"
                onClick={() => setEditingProposal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {propError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {propError}
              </p>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700">
                Proposal Title *
              </label>
              <input
                type="text"
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-800"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Problem Description *
                </label>
                <textarea
                  rows={3}
                  value={propProblem}
                  onChange={(e) => setPropProblem(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Suggested Improvements *
                </label>
                <textarea
                  rows={3}
                  value={propSolution}
                  onChange={(e) => setPropSolution(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-700 uppercase">
                Site Address
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={propLocation}
                  onChange={(e) => setPropLocation(e.target.value)}
                  placeholder="Site / Place Name *"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
                <input
                  type="text"
                  value={propStreet}
                  onChange={(e) => setPropStreet(e.target.value)}
                  placeholder="Street Address *"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
                <input
                  type="text"
                  value={propLandmark}
                  onChange={(e) => setPropLandmark(e.target.value)}
                  placeholder="Landmark (Optional)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
                <input
                  type="text"
                  value={propWard}
                  onChange={(e) => setPropWard(e.target.value)}
                  placeholder="Ward *"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={propCity}
                  onChange={(e) => setPropCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
                <input
                  type="text"
                  value={propStateName}
                  onChange={(e) => setPropStateName(e.target.value)}
                  placeholder="State"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-800"
                />
                <input
                  type="text"
                  maxLength={6}
                  value={propPincode}
                  onChange={(e) => setPropPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="PIN Code"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-emerald-800"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  User Suggested Vision Photo
                </p>
                <p className="text-[11px] text-slate-600">
                  {propAfterImage ? 'Vision photo attached' : 'No vision photo attached yet'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {propAfterImage ? 'Replace Photo' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAfterImageUpload}
                    className="hidden"
                  />
                </label>
                {propAfterImage && (
                  <button
                    type="button"
                    onClick={() => setPropAfterImage('')}
                    className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProposal(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-900 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Save Proposal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
