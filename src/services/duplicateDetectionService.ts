import type { Proposal } from '../types/civic'
import { calculateDistanceKm, formatDistanceLabel } from './locationService'

export interface DuplicateCheckRequest {
  title: string
  description: string
  locationName: string
  ward: string
  latitude?: number
  longitude?: number
}

export interface SimilarProposalMatch {
  id: string
  title: string
  category: Proposal['category']
  shortDescription: string
  locationName: string
  ward: string
  distanceKm?: number
  distanceLabel?: string
  createdAt: string
  stage: Proposal['stage']
  supportCount: number
  score: number
}

export interface DuplicateCheckResult {
  matches: SimilarProposalMatch[]
  source: 'backend-api' | 'local-similarity'
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'this',
  'that',
  'from',
  'near',
  'into',
  'are',
  'have',
  'has',
  'was',
  'were',
  'road',
  'park',
  'place',
  'area',
  'bengaluru',
  'ward',
  'issue',
  'need',
  'needs',
])

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  return new Set(words)
}

function computeLocalMatches(
  req: DuplicateCheckRequest,
  proposals: Proposal[],
): SimilarProposalMatch[] {
  const queryTokens = tokenize(
    `${req.title} ${req.description} ${req.locationName} ${req.ward}`,
  )
  const locationLower = req.locationName.trim().toLowerCase()
  const wardLower = req.ward.trim().toLowerCase()

  const scored: SimilarProposalMatch[] = []

  for (const p of proposals) {
    const targetTokens = tokenize(
      `${p.title} ${p.problemDescription} ${p.locationName} ${p.ward} ${p.category}`,
    )

    let overlap = 0
    for (const token of queryTokens) {
      if (targetTokens.has(token)) overlap += 1
    }
    const textScore =
      queryTokens.size > 0
        ? overlap / Math.max(2, Math.min(queryTokens.size, 8))
        : 0

    let locationMatchBoost = 0
    if (
      locationLower.length >= 3 &&
      p.locationName.toLowerCase().includes(locationLower)
    ) {
      locationMatchBoost += 0.35
    }
    if (wardLower.length >= 3 && p.ward.toLowerCase().includes(wardLower)) {
      locationMatchBoost += 0.15
    }

    let distanceKm: number | undefined
    let distanceLabel: string | undefined
    let proximityBoost = 0

    if (
      typeof req.latitude === 'number' &&
      typeof req.longitude === 'number' &&
      typeof p.address?.latitude === 'number' &&
      typeof p.address?.longitude === 'number'
    ) {
      distanceKm = calculateDistanceKm(
        req.latitude,
        req.longitude,
        p.address.latitude,
        p.address.longitude,
      )
      distanceLabel = formatDistanceLabel(distanceKm)
      if (distanceKm <= 0.5) proximityBoost = 0.45
      else if (distanceKm <= 1.5) proximityBoost = 0.25
    }

    const totalScore = textScore + locationMatchBoost + proximityBoost
    const hasRelevantMatch =
      (overlap >= 2 && totalScore >= 0.35) ||
      (typeof distanceKm === 'number' && distanceKm <= 0.5 && overlap >= 1) ||
      (locationMatchBoost >= 0.35 && overlap >= 1)

    if (hasRelevantMatch) {
      scored.push({
        id: p.id,
        title: p.title,
        category: p.category,
        shortDescription:
          p.problemDescription.length > 130
            ? `${p.problemDescription.slice(0, 127)}...`
            : p.problemDescription,
        locationName: p.locationName,
        ward: p.ward,
        distanceKm,
        distanceLabel,
        createdAt: p.createdAt,
        stage: p.stage,
        supportCount: p.likes + p.starredCount,
        score: totalScore,
      })
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, 3)
}

export async function checkSimilarProposals(
  request: DuplicateCheckRequest,
  existingProposals: Proposal[],
  signal?: AbortSignal,
): Promise<DuplicateCheckResult> {
  const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined

  if (apiBase) {
    const response = await fetch(
      `${apiBase.replace(/\/$/, '')}/api/proposals/check-duplicates`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal,
      },
    )
    if (!response.ok) {
      throw new Error(`Duplicate check failed (${response.status}).`)
    }
    const payload = (await response.json()) as { matches?: SimilarProposalMatch[] }
    return {
      matches: Array.isArray(payload.matches) ? payload.matches : [],
      source: 'backend-api',
    }
  }

  // Local similarity fallback when no backend API URL is configured
  await new Promise((resolve) => window.setTimeout(resolve, 220))
  return {
    matches: computeLocalMatches(request, existingProposals),
    source: 'local-similarity',
  }
}
