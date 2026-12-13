import { Award, ClipboardCheck } from 'lucide-react'
import { useState } from 'react'
import { useCivic } from '../context/CivicContext'
import type { NGORecommendation } from '../types/civic'

const RECOMMENDATION_OPTIONS: NGORecommendation[] = [
  'Recommended',
  'Needs Ecological Revision',
  'Not Feasible',
]

export function NGOAssessmentForm({
  proposalId,
  onSubmitted,
}: {
  proposalId: string
  onSubmitted?: () => void
}) {
  const { submitNgoAssessment } = useCivic()
  const [ecoScore, setEcoScore] = useState(88)
  const [impactScore, setImpactScore] = useState(92)
  const [recommendation, setRecommendation] =
    useState<NGORecommendation>('Recommended')
  const [feasibilityNote, setFeasibilityNote] = useState('')
  const [assessError, setAssessError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (feasibilityNote.trim().length < 15) {
      setAssessError(
        'Please enter an expert feasibility summary (minimum 15 characters).',
      )
      return
    }
    setAssessError('')
    submitNgoAssessment(
      proposalId,
      ecoScore,
      impactScore,
      feasibilityNote,
      recommendation,
    )
    setFeasibilityNote('')
    onSubmitted?.()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-2">
        <Award className="h-5 w-5 text-teal-700" />
        <h3 className="text-sm font-bold text-slate-950">
          Attach Expert Assessment
        </h3>
      </div>

      <div>
        <label className="text-xs font-bold text-slate-700">
          Recommendation Verdict
        </label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {RECOMMENDATION_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setRecommendation(opt)}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                recommendation === opt
                  ? opt === 'Not Feasible'
                    ? 'border-rose-700 bg-rose-700 text-white'
                    : opt === 'Needs Ecological Revision'
                      ? 'border-amber-600 bg-amber-500 text-slate-950'
                      : 'border-teal-900 bg-teal-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-bold text-slate-700">
            Ecological Score:{' '}
            <span className="font-mono text-emerald-800">{ecoScore}</span>
          </label>
          <input
            type="range"
            min={20}
            max={100}
            value={ecoScore}
            onChange={(e) => setEcoScore(Number(e.target.value))}
            className="mt-2 w-full accent-emerald-700"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700">
            Impact Score:{' '}
            <span className="font-mono text-amber-700">{impactScore}</span>
          </label>
          <input
            type="range"
            min={20}
            max={100}
            value={impactScore}
            onChange={(e) => setImpactScore(Number(e.target.value))}
            className="mt-2 w-full accent-amber-600"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-bold text-slate-700">
          Ecological &amp; Universal Design Notes *
        </label>
        <textarea
          rows={3}
          value={feasibilityNote}
          onChange={(e) => {
            setFeasibilityNote(e.target.value)
            setAssessError('')
          }}
          placeholder="Assess native species compatibility, rainwater runoff, wheelchair gradient..."
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-teal-700"
        />
        {assessError && (
          <p className="mt-1 text-xs font-semibold text-rose-600">{assessError}</p>
        )}
      </div>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800"
      >
        <ClipboardCheck className="h-4 w-4" />
        Attach NGO Assessment to Proposal
      </button>
    </form>
  )
}
