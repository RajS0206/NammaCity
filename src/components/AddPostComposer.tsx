import {
  Check,
  Film,
  Hash,
  ImagePlus,
  MapPin,
  MessageSquareText,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { AuthGateCard } from './AuthGateCard'
import { RoleBadge } from './DemoBadge'
import { useCivic } from '../context/CivicContext'
import type { SocialMediaType } from '../types/civic'

const PHOTO_FILTERS = [
  { id: 'original', label: 'Original', css: 'none' },
  { id: 'sunlit', label: 'Warm Sun', css: 'sepia(0.18) saturate(1.25) brightness(1.04)' },
  { id: 'lush', label: 'Lush Green', css: 'contrast(1.08) saturate(1.3) brightness(1.02)' },
  { id: 'mono', label: 'Crisp Mono', css: 'grayscale(1) contrast(1.12)' },
] as const

const SAMPLE_PHOTOS = [
  { label: 'Park', src: '/images/seed/hsr-after.jpg' },
  { label: 'Lake', src: '/images/seed/ulsoor-before.jpg' },
  { label: 'Street', src: '/images/seed/malleswaram-before.jpg' },
  { label: 'Plaza', src: '/images/seed/hebbal-after.jpg' },
]

async function bakePhotoFilter(src: string, cssFilter: string): Promise<string> {
  if (!src || cssFilter === 'none') return src
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth || 1080
        canvas.height = img.naturalHeight || 1080
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(src)
          return
        }
        ctx.filter = cssFilter
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.9))
      } catch {
        resolve(src)
      }
    }
    img.onerror = () => resolve(src)
    img.src = src
  })
}

export function AddPostComposer({ onPublished }: { onPublished: () => void }) {
  const { state, currentUser, createSocialPost } = useCivic()

  const [mediaType, setMediaType] = useState<SocialMediaType>('photo')
  const [caption, setCaption] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')
  const [photoFilterId, setPhotoFilterId] = useState<string>('original')
  const [location, setLocation] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>(['NammaBengaluru'])
  const [errorMsg, setErrorMsg] = useState('')
  const [isSharing, setIsSharing] = useState(false)

  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const videoInputRef = useRef<HTMLInputElement | null>(null)

  if (!state.isAuthenticated) {
    return (
      <AuthGateCard
        title="Sign in to Add a Post"
        description="Sign in or create a Citizen or Partner NGO account to share messages, photos, or videos."
      />
    )
  }

  const activePhotoFilter =
    PHOTO_FILTERS.find((f) => f.id === photoFilterId) ?? PHOTO_FILTERS[0]

  const switchMediaType = (type: SocialMediaType) => {
    setMediaType(type)
    setMediaUrl('')
    setErrorMsg('')
  }

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaUrl(reader.result)
        setErrorMsg('')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size <= 2.5 * 1024 * 1024) {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setMediaUrl(reader.result)
          setErrorMsg('')
        }
      }
      reader.readAsDataURL(file)
    } else {
      setMediaUrl(URL.createObjectURL(file))
      setErrorMsg('')
    }
  }

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '').replace(/\s+/g, '')
    if (!clean) return
    if (!tags.includes(clean)) setTags((prev) => [...prev, clean])
    setTagInput('')
  }

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (mediaType === 'photo' && !mediaUrl) {
      setErrorMsg('Please select or upload a photo to share.')
      return
    }
    if (mediaType === 'video' && !mediaUrl) {
      setErrorMsg('Please select a video file to share.')
      return
    }
    if (mediaType === 'message' && caption.trim().length < 3) {
      setErrorMsg('Please write a message to share.')
      return
    }
    if (mediaType !== 'message' && caption.trim().length === 0) {
      setErrorMsg('Add a short caption for your post.')
      return
    }

    setIsSharing(true)
    const finalMedia =
      mediaType === 'photo'
        ? await bakePhotoFilter(mediaUrl, activePhotoFilter.css)
        : mediaUrl || undefined

    createSocialPost({
      mediaType,
      caption: caption.trim(),
      mediaUrl: finalMedia,
      location: location.trim() || undefined,
      tags,
    })

    setIsSharing(false)
    onPublished()
  }

  return (
    <form
      onSubmit={handleShare}
      className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Post Type Selector */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => switchMediaType('photo')}
          className={`flex items-center justify-center gap-2 py-3 text-xs font-bold transition ${
            mediaType === 'photo'
              ? 'bg-emerald-900 text-white'
              : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
          }`}
        >
          <ImagePlus className="h-4 w-4" />
          Photo
        </button>
        <button
          type="button"
          onClick={() => switchMediaType('video')}
          className={`flex items-center justify-center gap-2 border-x border-slate-200 py-3 text-xs font-bold transition ${
            mediaType === 'video'
              ? 'bg-emerald-900 text-white'
              : 'text-slate-700 hover:bg-amber-50 hover:text-amber-900'
          }`}
        >
          <Video className="h-4 w-4" />
          Video
        </button>
        <button
          type="button"
          onClick={() => switchMediaType('message')}
          className={`flex items-center justify-center gap-2 py-3 text-xs font-bold transition ${
            mediaType === 'message'
              ? 'bg-emerald-900 text-white'
              : 'text-slate-700 hover:bg-teal-50 hover:text-teal-900'
          }`}
        >
          <MessageSquareText className="h-4 w-4" />
          Message
        </button>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* Author */}
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${currentUser.accentBg}`}
          >
            {currentUser.avatarInitials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-950">
                {currentUser.name}
              </span>
              <RoleBadge role={currentUser.role} label={currentUser.badgeLabel} />
            </div>
            <p className="text-[11px] text-slate-500">
              @{currentUser.name.toLowerCase().replace(/[^a-z0-9]/g, '')} · {currentUser.ward}
            </p>
          </div>
        </div>

        {/* PHOTO UPLOAD */}
        {mediaType === 'photo' && (
          <div className="space-y-3">
            {mediaUrl ? (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
                  <img
                    src={mediaUrl}
                    alt="Selected post"
                    style={{ filter: activePhotoFilter.css }}
                    className="max-h-[420px] w-full object-cover"
                  />
                  <div className="absolute top-3 right-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="rounded-xl bg-slate-950/80 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-xs hover:bg-slate-900"
                    >
                      Change Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaUrl('')}
                      className="rounded-xl bg-rose-900/90 p-1.5 text-white hover:bg-rose-800"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Sparkles className="h-3 w-3 text-amber-600" />
                    Tone:
                  </span>
                  {PHOTO_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPhotoFilterId(f.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        photoFilterId === f.id
                          ? 'bg-slate-900 text-amber-300'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-7 text-center">
                <ImagePlus className="mx-auto h-9 w-9 text-emerald-700" />
                <p className="mt-2 text-xs font-bold text-slate-800">
                  Upload a photo from your device
                </p>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="mt-3 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Choose Photo
                </button>

                <div className="mt-5 border-t border-slate-200 pt-3">
                  <p className="text-[11px] text-slate-500">
                    Or try a quick Bengaluru snapshot:
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {SAMPLE_PHOTOS.map((s) => (
                      <button
                        key={s.src}
                        type="button"
                        onClick={() => setMediaUrl(s.src)}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-emerald-700"
                      >
                        <img
                          src={s.src}
                          alt={s.label}
                          className="h-12 w-full object-cover"
                        />
                        <span className="block py-1 text-[10px] font-semibold text-slate-700">
                          {s.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />
          </div>
        )}

        {/* VIDEO UPLOAD */}
        {mediaType === 'video' && (
          <div>
            {mediaUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-black">
                <video
                  src={mediaUrl}
                  controls
                  playsInline
                  className="max-h-[420px] w-full"
                />
                <div className="absolute top-3 right-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="rounded-xl bg-slate-950/80 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-900"
                  >
                    Change Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaUrl('')}
                    className="rounded-xl bg-rose-900/90 p-1.5 text-white hover:bg-rose-800"
                    aria-label="Remove video"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <Film className="mx-auto h-9 w-9 text-amber-600" />
                <p className="mt-2 text-xs font-bold text-slate-800">
                  Upload a neighborhood video (MP4, WebM, MOV)
                </p>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="mt-3 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Choose Video
                </button>
              </div>
            )}
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoSelect}
              className="hidden"
            />
          </div>
        )}

        {/* X-STYLE MESSAGE / CAPTION */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              {mediaType === 'message' ? 'Post Message *' : 'Caption *'}
            </label>
            {mediaType === 'message' && (
              <span
                className={`font-mono text-[11px] font-bold ${
                  caption.length >= 260
                    ? 'text-rose-600'
                    : caption.length >= 200
                      ? 'text-amber-600'
                      : 'text-slate-400'
                }`}
              >
                {caption.length}/280
              </span>
            )}
          </div>
          <textarea
            rows={mediaType === 'message' ? 4 : 3}
            maxLength={mediaType === 'message' ? 280 : 2200}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={
              mediaType === 'message'
                ? "What's happening in your neighborhood?"
                : 'Write a caption...'
            }
            className={`mt-1.5 w-full resize-none rounded-xl border px-3.5 py-2.5 outline-none focus:border-emerald-800 ${
              mediaType === 'message'
                ? 'border-slate-200 bg-slate-50/40 text-base leading-relaxed text-slate-950'
                : 'border-slate-200 text-sm'
            }`}
          />
        </div>

        {/* Location & Hashtags */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <MapPin className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-amber-600" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Add location (optional)"
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-8 text-xs outline-none focus:border-emerald-800"
            />
          </div>
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Hash className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-emerald-700" />
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddTag()
                  }
                }}
                placeholder="Add hashtag"
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-8 text-xs outline-none focus:border-emerald-800"
              />
            </div>
            <button
              type="button"
              onClick={handleAddTag}
              className="rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Add
            </button>
          </div>
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900 hover:bg-rose-50 hover:text-rose-800"
              >
                #{tag}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}

        {errorMsg && (
          <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>
        )}

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={isSharing}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {isSharing
              ? 'Posting...'
              : mediaType === 'message'
                ? 'Post'
                : 'Share Post'}
          </button>
        </div>
      </div>
    </form>
  )
}
