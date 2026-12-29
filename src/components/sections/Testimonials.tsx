import { useCallback, useEffect, useMemo, useState } from 'react'
import { m } from 'framer-motion'
import { Edit3, Plus, Quote, RefreshCw, Star, Trash2 } from 'lucide-react'
import { useAuth } from '../../contexts/useAuth'
import { useReviews } from '../../hooks/useReviews'
import type { ReviewRow } from '../../types/database'
import { SectionTitle } from '../SectionTitle'
import { AuthPanel } from '../reviews/AuthPanel'
import { ReviewModal } from '../reviews/ReviewModal'
import { OPEN_REVIEW_FORM_EVENT } from '../../utils/reviewEvents'

export function Testimonials() {
  const { user, role, configured, loading: authLoading, error: authError, ensureVisitorSession } = useAuth()
  const { reviews, loading, busy, error, notice, refresh, submit, update, remove, moderate } = useReviews(user?.id)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ReviewRow | null>(null)
  const visible = useMemo(() => reviews.filter((review) => review.status === 'published'), [reviews])
  const average = useMemo(() => visible.length ? visible.reduce((sum, review) => sum + review.rating, 0) / visible.length : 0, [visible])

  const saveNewReview = async (draft: { name: string; rating: number; text: string }) => {
    if (!user && !await ensureVisitorSession()) return false
    const saved = await submit(draft)
    if (saved) setFormOpen(false)
    return saved
  }
  const saveEdit = async (draft: { name: string; rating: number; text: string }) => {
    if (!editing) return false
    const saved = await update(editing.id, draft)
    if (saved) setEditing(null)
    return saved
  }
  const startReview = useCallback(() => {
    setFormOpen(true)
    if (!user && !authLoading) void ensureVisitorSession()
  }, [user, authLoading, ensureVisitorSession])
  useEffect(() => {
    let fallbackTimer: number | undefined
    const finishScrollAndOpen = () => {
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer)
      fallbackTimer = undefined
      document.removeEventListener('scrollend', finishScrollAndOpen)
      startReview()
    }
    const openAfterHeroScroll = () => {
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer)
      document.removeEventListener('scrollend', finishScrollAndOpen)
      document.addEventListener('scrollend', finishScrollAndOpen, { once: true })
      fallbackTimer = window.setTimeout(finishScrollAndOpen, 1000)
    }
    window.addEventListener(OPEN_REVIEW_FORM_EVENT, openAfterHeroScroll)
    return () => {
      window.removeEventListener(OPEN_REVIEW_FORM_EVENT, openAfterHeroScroll)
      document.removeEventListener('scrollend', finishScrollAndOpen)
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer)
    }
  }, [startReview])
  const formatDate = (date: string) => new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

  return <section id="reviews" className="reviews section"><div className="container">
    <SectionTitle eyebrow="Community Reviews" title="Learn through trust" text="Reviews are shared across the school community. Published reviews are visible to everyone." />
    <AuthPanel />
    <div className="review-summary">
      <div className="rating-score"><strong>{average ? average.toFixed(1) : '—'}</strong><div><div className="stars" aria-label={`${average ? average.toFixed(1) : 'No'} out of 5 stars`}>{[1, 2, 3, 4, 5].map((rating) => <Star key={rating} fill={rating <= Math.round(average) ? 'currentColor' : 'none'} />)}</div><small>{visible.length} published review{visible.length === 1 ? '' : 's'}</small></div></div>
      <div className="rating-bars" aria-label="Rating distribution">{[5, 4, 3, 2, 1].map((rating) => {
        const count = visible.filter((review) => review.rating === rating).length
        const percent = visible.length ? count / visible.length * 100 : 0
        return <div key={rating}><span>{rating}</span><Star size={12} fill="currentColor" /><i><b style={{ width: `${percent}%` }} /></i><small>{count}</small></div>
      })}</div>
      <div className="review-actions">
        <button className="button dark" onClick={startReview} disabled={!configured} title={!user ? 'Continue as a visitor' : undefined}><Plus size={16} /> Write a review</button>
        {user && <button className="owner-button" onClick={() => void refresh()} disabled={loading}><RefreshCw size={13} /> Refresh reviews</button>}
      </div>
    </div>
    {error && <div className="notice error-notice" role="alert">{error}</div>}
    {notice && <div className="notice" role="status">{notice}</div>}
    {loading
      ? <div className="review-state" role="status">Loading reviews…</div>
      : <div className="review-list">
        {reviews.map((review) => {
          const isAdmin = Boolean(user && !user.is_anonymous && role === 'admin')
          return <m.article className="review-card" key={review.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <div className="reviewer"><span aria-hidden="true">{review.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><div><b>{review.name}</b><time dateTime={review.created_at}>{formatDate(review.created_at)}</time></div>{review.status === 'hidden' && <span className="review-status">Hidden</span>}</div>
            <div className="stars small" aria-label={`${review.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((rating) => <Star key={rating} size={14} fill={rating <= review.rating ? 'currentColor' : 'none'} />)}</div>
            <p>{review.text}</p>
            {isAdmin && <div className="review-controls">
              <button onClick={() => setEditing(review)} disabled={busy}><Edit3 size={14} /> Edit</button>
              <button onClick={() => void moderate(review.id, review.status === 'published' ? 'hidden' : 'published')} disabled={busy}>{review.status === 'published' ? 'Hide' : 'Restore'}</button>
              <button onClick={() => {
                if (window.confirm(`Delete this review by ${review.name}? This cannot be undone.`)) void remove(review.id)
              }} disabled={busy}><Trash2 size={14} /> Delete</button>
            </div>}
          </m.article>
        })}
        {reviews.length === 0 && <div className="empty-reviews"><Quote /><h3>No published reviews yet</h3><p>Be the first to share your learning experience.</p></div>}
      </div>}
  </div>
  {formOpen && <ReviewModal title="Write a review" onClose={() => setFormOpen(false)} onSave={saveNewReview} sessionLoading={!user && authLoading} sessionError={!user ? authError : ''} onRetrySession={ensureVisitorSession} />}
  {editing && <ReviewModal title="Edit review" review={editing} onClose={() => setEditing(null)} onSave={saveEdit} />}
  </section>
}
