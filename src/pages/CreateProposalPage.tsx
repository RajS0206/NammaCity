import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Heart,
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  Pencil,
  SearchCheck,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthGateCard } from '../components/AuthGateCard'
import { StageBadge } from '../components/DemoBadge'
import { LocationMapPicker } from '../components/LocationMapPicker'
import {
  MultiImageUploader,
  type UploadedCompressedImage,
} from '../components/MultiImageUploader'
import { useCivic } from '../context/CivicContext'
import {
  checkSimilarProposals,
  type SimilarProposalMatch,
} from '../services/duplicateDetectionService'
import { reverseGeocodeCoordinates } from '../services/locationService'

type DuplicateStatus = 'idle' | 'checking' | 'found' | 'none' | 'error'

export function CreateProposalPage() {
  const { state, createProposal, toggleProposalLike } = useCivic()

  // Section 1: Problem Details
  const [title, setTitle] = useState('')
  const [problemDescription, setProblemDescription] = useState('')

  // Section 2: Location & Map State
  const [locationName, setLocationName] = useState('')
  const [streetAddress, setStreetAddress] = useState('')
  const [landmark, setLandmark] = useState('')
  const [ward, setWard] = useState('Ward 80 · Indiranagar')
  const [city, setCity] = useState('Bengaluru')
  const [stateName, setStateName] = useState('Karnataka')
  const [pincode, setPincode] = useState('560038')
  const [latitude, setLatitude] = useState<number | undefined>(undefined)
  const [longitude, setLongitude] = useState<number | undefined>(undefined)
  const [isEditingLocation, setIsEditingLocation] = useState(true)
  const [isDetectingLocation, setIsDetectingLocation] = useState(false)
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false)
  const [locationNotice, setLocationNotice] = useState('')
  const [locationError, setLocationError] = useState('')
  const geocodeAbortRef = useRef<AbortController | null>(null)

  // Section 3: Photos & Suggested Transformation
  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedCompressedImage[]>([])
  const [afterPhotos, setAfterPhotos] = useState<UploadedCompressedImage[]>([])
  const [suggestedImprovements, setSuggestedImprovements] = useState('')

  // Feature 2 (#5): Duplicate Detection State
  const [duplicateStatus, setDuplicateStatus] = useState<DuplicateStatus>('idle')
  const [similarMatches, setSimilarMatches] = useState<SimilarProposalMatch[]>([])
  const [duplicateError, setDuplicateError] = useState('')
  const [duplicateRetryTick, setDuplicateRetryTick] = useState(0)

  // Submission State
  const [errorMsg, setErrorMsg] = useState('')
  const [submittedProposalId, setSubmittedProposalId] = useState<string | null>(null)
  const [previewProposalId, setPreviewProposalId] = useState<string | null>(null)
  const previewProposal = previewProposalId
    ? state.proposals.find((p) => p.id === previewProposalId) ?? null
    : null

  // Debounced Duplicate Check
  useEffect(() => {
    const hasEnoughInput =
      title.trim().length >= 5 || problemDescription.trim().length >= 12
    if (!hasEnoughInput) {
      setDuplicateStatus('idle')
      setSimilarMatches([])
      setDuplicateError('')
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setDuplicateStatus('checking')
      setDuplicateError('')
      try {
        const res = await checkSimilarProposals(
          {
            title,
            description: problemDescription,
            locationName,
            ward,
            latitude,
            longitude,
          },
          state.proposals,
          controller.signal,
        )
        if (controller.signal.aborted) return
        setSimilarMatches(res.matches)
        setDuplicateStatus(res.matches.length > 0 ? 'found' : 'none')
      } catch (err) {
        if (controller.signal.aborted) return
        setDuplicateError(
          err instanceof Error
            ? err.message
            : 'Unable to check for similar proposals right now.',
        )
        setDuplicateStatus('error')
      }
    }, 500)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [
    title,
    problemDescription,
    locationName,
    ward,
    latitude,
    longitude,
    state.proposals,
    duplicateRetryTick,
  ])

  if (!state.isAuthenticated || state.currentRole === 'ngo') {
    return (
      <AuthGateCard
        title={
          state.isAuthenticated
            ? 'Citizen Account Required'
            : 'Sign in to Submit a Proposal'
        }
        description={
          state.isAuthenticated
            ? 'Only Citizen accounts submit new civic proposals. Use the NGO Portal to review, claim, and assess proposals.'
            : 'Sign in or create a Citizen account to publish photo-backed proposals.'
        }
        role="citizen"
        secondaryTo={state.isAuthenticated ? '/ngo' : '/feed'}
        secondaryLabel={state.isAuthenticated ? 'Open NGO Portal' : 'Back to CivicFeed'}
      />
    )
  }

  const applyReverseGeocode = async (lat: number, lng: number) => {
    geocodeAbortRef.current?.abort()
    const controller = new AbortController()
    geocodeAbortRef.current = controller

    setIsReverseGeocoding(true)
    setLocationError('')
    try {
      const result = await reverseGeocodeCoordinates(lat, lng, controller.signal)
      if (controller.signal.aborted) return
      setStreetAddress(result.streetAddress)
      if (result.landmark) setLandmark(result.landmark)
      setWard(result.ward)
      setCity(result.city)
      setStateName(result.state)
      setPincode(result.pincode)
      if (!locationName.trim()) {
        setLocationName(result.landmark || result.streetAddress.split(',')[0] || result.ward)
      }
      setLocationNotice(`Address updated for ${lat.toFixed(5)}, ${lng.toFixed(5)}.`)
    } catch (err) {
      if (controller.signal.aborted) return
      setLocationError(
        err instanceof Error
          ? `${err.message} You can still type the address manually below.`
          : 'Could not look up street address. Please enter the address manually.',
      )
    } finally {
      if (!controller.signal.aborted) {
        setIsReverseGeocoding(false)
      }
    }
  }

  const handleDetectLocation = () => {
    setLocationError('')
    setLocationNotice('')
    if (!navigator.geolocation) {
      setLocationError(
        'Geolocation is not supported by your browser. Please pick a spot on the map or type the address manually.',
      )
      return
    }

    setIsDetectingLocation(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        setLatitude(lat)
        setLongitude(lng)
        setIsDetectingLocation(false)
        void applyReverseGeocode(lat, lng)
      },
      (geoErr) => {
        setIsDetectingLocation(false)
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setLocationError(
            'Location permission denied. Click on the map or type the street address manually.',
          )
        } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
          setLocationError(
            'GPS position unavailable right now. Use the map pin or enter the address manually.',
          )
        } else if (geoErr.code === geoErr.TIMEOUT) {
          setLocationError(
            'Location detection timed out. Please retry or select the spot on the map.',
          )
        } else {
          setLocationError(
            'Unable to detect your location. Please enter the address manually.',
          )
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    )
  }

  const handleMapLocationChange = (lat: number, lng: number) => {
    const fixedLat = Number(lat.toFixed(6))
    const fixedLng = Number(lng.toFixed(6))
    setLatitude(fixedLat)
    setLongitude(fixedLng)
    void applyReverseGeocode(fixedLat, fixedLng)
  }

  const validateAll = (): boolean => {
    setErrorMsg('')
    if (title.trim().length < 8) {
      setErrorMsg('Please enter a clear proposal title (minimum 8 characters).')
      return false
    }
    if (problemDescription.trim().length < 20) {
      setErrorMsg(
        'Please describe the current public-space problem (minimum 20 characters).',
      )
      return false
    }
    if (locationName.trim().length < 4) {
      setErrorMsg('Please enter the public site or place name.')
      return false
    }
    if (streetAddress.trim().length < 5) {
      setErrorMsg('Please enter the street or cross road address.')
      return false
    }
    if (ward.trim().length < 3 || city.trim().length < 2 || stateName.trim().length < 2) {
      setErrorMsg('Please complete the ward, city, and state fields.')
      return false
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setErrorMsg('Please enter a valid 6-digit PIN code (e.g., 560038).')
      return false
    }
    if (uploadedPhotos.length === 0) {
      setErrorMsg('Please upload at least one photo of the current site condition.')
      return false
    }
    if (afterPhotos.length === 0) {
      setErrorMsg(
        'Please upload at least one suggested vision photo showing how this place can look.',
      )
      return false
    }
    if (suggestedImprovements.trim().length < 15) {
      setErrorMsg('Please outline your suggested improvements (minimum 15 characters).')
      return false
    }
    return true
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateAll()) return
    const id = createProposal({
      title,
      problemDescription,
      suggestedImprovements,
      locationName,
      ward,
      address: {
        streetAddress: streetAddress.trim(),
        landmark: landmark.trim() || undefined,
        ward: ward.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        latitude,
        longitude,
      },
      beforeImage: uploadedPhotos[0].dataUrl,
      beforeImages: uploadedPhotos.map((p) => p.dataUrl),
      afterImage: afterPhotos[0].dataUrl,
      afterImages: afterPhotos.map((p) => p.dataUrl),
    })
    setSubmittedProposalId(id)
  }

  if (submittedProposalId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xl sm:p-10"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-bold text-slate-950">
            Proposal Added to CivicFeed!
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Your proposal <strong>&ldquo;{title}&rdquo;</strong> with{' '}
            {uploadedPhotos.length} current and {afterPhotos.length} suggested photo(s) has been published to CivicFeed for community &amp; NGO review.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={`/proposals/${submittedProposalId}`}
              className="rounded-2xl bg-emerald-900 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-800"
            >
              View Proposal Details
            </Link>
            <Link
              to="/feed"
              className="rounded-2xl bg-amber-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              See It on CivicFeed
            </Link>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-serif text-3xl font-bold text-slate-950 sm:text-4xl">
          Create a Civic Transformation Proposal
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pin the exact Bengaluru location, attach compressed site photos, check for existing similar proposals, and publish to CivicFeed.
        </p>
      </div>

      {/* Single-Page Proposal Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-md sm:p-8"
      >
        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {errorMsg}
          </div>
        )}

        {/* Section 1: Problem Details */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold tracking-wider text-emerald-900 uppercase">
            1. Proposal &amp; Problem Details
          </h2>
          <div>
            <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
              Proposal Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Restoring Shaded Walkway & Seating at Ulsoor West Gate"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-800"
            />
          </div>

          <div>
            <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
              Description of the Problem *
            </label>
            <textarea
              rows={3}
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              placeholder="Explain safety hazards, broken infrastructure, waterlogging, poor lighting, or accessibility barriers..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-800"
            />
          </div>
        </section>

        {/* Feature 2 (#5): Debounced Similar / Duplicate Proposals Check */}
        {duplicateStatus !== 'idle' && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
            {duplicateStatus === 'checking' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
                  Checking for similar existing proposals nearby...
                </div>
                <div className="h-14 animate-pulse rounded-xl bg-slate-200/70" />
              </div>
            )}

            {duplicateStatus === 'none' && (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                <SearchCheck className="h-4 w-4 text-emerald-700" />
                No similar existing proposals found for this description and area.
              </div>
            )}

            {duplicateStatus === 'error' && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800">
                <span className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  {duplicateError}
                </span>
                <button
                  type="button"
                  onClick={() => setDuplicateRetryTick((t) => t + 1)}
                  className="rounded-lg border border-rose-300 bg-white px-3 py-1 font-bold hover:bg-rose-50"
                >
                  Retry Check
                </button>
              </div>
            )}

            {duplicateStatus === 'found' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <h3 className="text-sm font-bold text-slate-950">
                      Similar Proposals Found ({similarMatches.length})
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    Review existing issues before submitting a duplicate
                  </span>
                </div>

                <div className="space-y-2.5">
                  {similarMatches.map((match) => (
                    <div
                      key={match.id}
                      className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-slate-400">
                            {match.id}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                            {match.category}
                          </span>
                          <StageBadge stage={match.stage} />
                        </div>
                        {match.distanceLabel && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                            {match.distanceLabel}
                          </span>
                        )}
                      </div>

                      <h4 className="mt-1.5 text-sm font-bold text-slate-950">
                        {match.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {match.shortDescription}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                        <div className="flex flex-wrap items-center gap-3 text-slate-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                            <MapPin className="h-3 w-3 text-amber-600" />
                            {match.locationName} ({match.ward})
                          </span>
                          <span>
                            {new Date(match.createdAt).toLocaleDateString('en-IN')}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                            <Heart className="h-3 w-3" />
                            {match.supportCount} supporters
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setPreviewProposalId(match.id)}
                          className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
                        >
                          View Details
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 2: Automatic Address Detection, Interactive Map & Structured Address */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-amber-300">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  2. Site Location, Map &amp; Address
                </h2>
                <p className="text-xs text-slate-500">
                  Auto-detect your GPS location, drag the map pin, or type the address manually.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isDetectingLocation || isReverseGeocoding}
                onClick={handleDetectLocation}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {isDetectingLocation || isReverseGeocoding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5 text-amber-300" />
                )}
                {isDetectingLocation
                  ? 'Detecting GPS...'
                  : isReverseGeocoding
                    ? 'Resolving Address...'
                    : 'Detect My Location'}
              </button>

              <button
                type="button"
                onClick={() => setIsEditingLocation((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  isEditingLocation
                    ? 'border-emerald-800 bg-emerald-50 text-emerald-950'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isEditingLocation ? (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Lock Location
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Location
                  </>
                )}
              </button>
            </div>
          </div>

          {locationNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
              {locationNotice}
            </div>
          )}

          {locationError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950">
              {locationError}
            </div>
          )}

          {/* Interactive Leaflet Map Preview */}
          <LocationMapPicker
            latitude={latitude}
            longitude={longitude}
            interactive={isEditingLocation}
            onLocationSelect={handleMapLocationChange}
          />

          {/* Latitude & Longitude Readout */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Latitude
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={latitude ?? ''}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  setLatitude(Number.isFinite(n) && e.target.value !== '' ? n : undefined)
                }}
                placeholder="Click Detect My Location or pick on map"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 outline-none focus:border-emerald-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Longitude
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={longitude ?? ''}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  setLongitude(Number.isFinite(n) && e.target.value !== '' ? n : undefined)
                }}
                placeholder="Click Detect My Location or pick on map"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Site / Place Name *
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g., 12th Main Corner Pocket Park"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Street / Cross Road Address *
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="e.g., 12th Main Rd, HAL 2nd Stage, Indiranagar"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Nearest Landmark (Optional)
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g., Opposite Metro Pillar 42 / Near BDA Complex"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Ward / Locality *
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                placeholder="e.g., Ward 80 · Indiranagar"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                City *
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                State *
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Karnataka"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                PIN Code *
              </label>
              <input
                type="text"
                readOnly={!isEditingLocation}
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="560038"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-emerald-800"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Multi-Image Upload + Auto Compression & Suggested Transformation */}
        <section className="space-y-6">
          <h2 className="text-sm font-bold tracking-wider text-emerald-900 uppercase">
            3. Upload Photographs &amp; Suggested Transformation
          </h2>

          <div>
            <label className="mb-2 block text-xs font-bold tracking-wider text-slate-600 uppercase">
              Current Site Photographs (Before) *
            </label>
            <MultiImageUploader
              images={uploadedPhotos}
              onChange={setUploadedPhotos}
            />
          </div>

          <div>
            <label className="text-xs font-bold tracking-wider text-slate-600 uppercase">
              Suggested Improvements *
            </label>
            <textarea
              rows={3}
              value={suggestedImprovements}
              onChange={(e) => setSuggestedImprovements(e.target.value)}
              placeholder="Describe design upgrades: e.g., permeable granite walkways, rainwater bioswales, native shade trees, warm solar bollards..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-800"
            />
          </div>

          {/* Required User Suggested Photos (Multi-Upload + Compression) */}
          <div>
            <label className="mb-2 block text-xs font-bold tracking-wider text-emerald-900 uppercase">
              Suggested Transformation Photographs (After — How It Can Look) *
            </label>
            <MultiImageUploader
              images={afterPhotos}
              onChange={setAfterPhotos}
              dropTitle="Drag & drop suggested transformation photos here"
              primaryBadgeLabel="Primary Vision"
            />
          </div>
        </section>

        {/* Submit Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-500">
            Publishes directly to <strong>CivicFeed</strong> with live <strong>Project Progress</strong>.
          </p>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md transition hover:bg-amber-400"
          >
            <CheckCircle2 className="h-4 w-4" />
            Submit Proposal
          </button>
        </div>
      </form>

      {/* Similar Proposal Quick Details Modal */}
      {previewProposal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-xs"
          onClick={() => setPreviewProposalId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="my-8 w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                    {previewProposal.category}
                  </span>
                  <StageBadge stage={previewProposal.stage} />
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-950">
                  {previewProposal.title}
                </h3>
                <p className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                  <MapPin className="h-3.5 w-3.5" />
                  {previewProposal.address?.streetAddress || previewProposal.locationName} ({previewProposal.ward})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProposalId(null)}
                aria-label="Close preview"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              {(previewProposal.afterImage || previewProposal.beforeImage) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {previewProposal.afterImage && (
                    <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-slate-100">
                      <span className="absolute top-2 left-2 rounded-full bg-emerald-900/90 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                        Suggested Photo
                      </span>
                      <img
                        src={previewProposal.afterImage}
                        alt={`${previewProposal.title} — Suggested`}
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  )}
                  {previewProposal.beforeImage && (
                    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                      <span className="absolute top-2 left-2 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                        Original Photo
                      </span>
                      <img
                        src={previewProposal.beforeImage}
                        alt={`${previewProposal.title} — Original`}
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2 text-sm leading-relaxed text-slate-700">
                <p>{previewProposal.problemDescription}</p>
                {previewProposal.suggestedImprovements && (
                  <p className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs leading-relaxed text-emerald-950">
                    <span className="font-bold">Proposed idea: </span>
                    {previewProposal.suggestedImprovements}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => toggleProposalLike(previewProposal.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    previewProposal.likedByMe
                      ? 'bg-rose-600 text-white'
                      : 'border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${previewProposal.likedByMe ? 'fill-white' : ''}`}
                  />
                  {previewProposal.likedByMe
                    ? `Supported (${previewProposal.likes})`
                    : `Support Existing (${previewProposal.likes})`}
                </button>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/proposals/${previewProposal.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    Open Full Page
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPreviewProposalId(null)}
                    className="rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    Back to My Proposal
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
