import { useState, type FormEvent } from 'react'
import { Star, X } from 'lucide-react'
import { REVIEW_LIMITS, type ReviewDraft } from '../../types/review'
import type { ReviewRow } from '../../types/database'
import { useModalAccessibility } from './useModalAccessibility'

export function ReviewModal({ title, review, onClose, onSave, sessionLoading = false, sessionError = '', onRetrySession }: { title: string; review?: ReviewRow; onClose: () => void; onSave: (draft: ReviewDraft) => Promise<boolean>; sessionLoading?: boolean; sessionError?: string; onRetrySession?: () => Promise<boolean> }) {
  const [name, setName] = useState(review?.name ?? '')
  const [rating, setRating] = useState(review?.rating ?? 5)
  const [text, setText] = useState(review?.text ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const dialogRef = useModalAccessibility<HTMLFormElement>(onClose)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (name.trim().length < 2 || name.trim().length > REVIEW_LIMITS.name || text.trim().length < 10 || text.trim().length > REVIEW_LIMITS.text) {
      setError(`Enter a name of 2–${REVIEW_LIMITS.name} characters and a review of 10–${REVIEW_LIMITS.text} characters.`)
      return
    }
    setSaving(true)
    try {
      const saved = await onSave({ name: name.trim(), rating, text: text.trim() })
      if (!saved) setError('Your review could not be saved. Check the error message and try again.')
    } finally {
      setSaving(false)
    }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <form ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="review-modal-title" tabIndex={-1} onSubmit={submit}>
      <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog"><X /></button>
      <h3 id="review-modal-title">{title}</h3>
      {sessionLoading && <p role="status">Preparing a secure visitor session. You can fill out the form while it connects.</p>}
      {sessionError && <div className="form-error" role="alert">{sessionError}{onRetrySession && <button type="button" className="auth-text-button" onClick={() => void onRetrySession()}>Retry secure connection</button>}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <label htmlFor="review-name">Name<input id="review-name" maxLength={REVIEW_LIMITS.name} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(error && (name.trim().length < 2 || name.trim().length > REVIEW_LIMITS.name))} disabled={saving} /></label>
      <fieldset disabled={saving}><legend>Rating</legend><div className="rating-input" role="group" aria-label="Choose a star rating">
        {[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} onClick={() => setRating(value)} aria-label={`${value} star${value > 1 ? 's' : ''}`} aria-pressed={rating === value}><Star fill={value <= rating ? 'currentColor' : 'none'} /></button>)}
      </div></fieldset>
      <label htmlFor="review-text">Review<textarea id="review-text" rows={5} maxLength={REVIEW_LIMITS.text} value={text} onChange={(event) => setText(event.target.value)} aria-invalid={Boolean(error && (text.trim().length < 10 || text.trim().length > REVIEW_LIMITS.text))} disabled={saving} /></label>
      <button className="button primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save review'}</button>
    </form>
  </div>
}
