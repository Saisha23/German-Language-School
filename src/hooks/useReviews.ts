import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createReview, deleteReview, editReview, fetchReviews, setReviewStatus } from '../services/reviewService'
import { supabaseClient } from '../services/supabase'
import type { Database, ReviewRow, ReviewStatus } from '../types/database'
import type { ReviewDraft, ReviewResult } from '../types/review'

interface ReviewSnapshot {
  key: string
  reviews: ReviewRow[]
  error: string
}

export function useReviews(userId: string | undefined) {
  const requestNumber = useRef(0)
  const key = userId ?? 'public'
  const [snapshot, setSnapshot] = useState<ReviewSnapshot>({ key: '', reviews: [], error: '' })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const refresh = useCallback(async () => {
    const currentRequest = ++requestNumber.current
    if (!supabaseClient) {
      if (currentRequest === requestNumber.current) {
        setSnapshot({ key, reviews: [], error: 'Supabase is not configured. Shared reviews are unavailable.' })
      }
      return false
    }
    try {
      const result = await fetchReviews(supabaseClient)
      if (currentRequest !== requestNumber.current) return false
      if (!result.ok) {
        setSnapshot({ key, reviews: [], error: `Reviews could not be loaded: ${result.error}` })
        return false
      }
      setSnapshot({ key, reviews: result.value, error: '' })
      return true
    } catch {
      if (currentRequest === requestNumber.current) {
        setSnapshot({ key, reviews: [], error: 'Reviews could not be loaded. Check your connection and try again.' })
      }
      return false
    }
  }, [key])

  useEffect(() => {
    void Promise.resolve().then(refresh)
    return () => { requestNumber.current += 1 }
  }, [refresh])

  const execute = useCallback(async <T,>(operation: (client: SupabaseClient<Database>) => Promise<ReviewResult<T>>, successMessage: string) => {
    if (!supabaseClient) {
      setActionError('Supabase is not configured. Shared reviews are unavailable.')
      return false
    }
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const result = await operation(supabaseClient)
      if (!result.ok) {
        setActionError(result.error)
        return false
      }
      setNotice(successMessage)
      return refresh()
    } catch {
      setActionError('The request could not be completed. Check your connection and try again.')
      return false
    } finally {
      setBusy(false)
    }
  }, [refresh])

  const submit = useCallback((draft: ReviewDraft) =>
    execute((client) => createReview(client, draft), 'Your review has been published.'), [execute])
  const update = useCallback((id: string, draft: ReviewDraft) =>
    execute((client) => editReview(client, id, draft), 'Review updated.'), [execute])
  const remove = useCallback((id: string) =>
    execute((client) => deleteReview(client, id), 'Review deleted.'), [execute])
  const moderate = useCallback((id: string, status: ReviewStatus) =>
    execute((client) => setReviewStatus(client, id, status), status === 'hidden' ? 'Review hidden from public view.' : 'Review restored to public view.'), [execute])

  const matchesCurrentUser = snapshot.key === key
  return {
    reviews: matchesCurrentUser ? snapshot.reviews : [],
    loading: !matchesCurrentUser,
    busy,
    error: actionError || (matchesCurrentUser ? snapshot.error : ''),
    notice,
    refresh,
    submit,
    update,
    remove,
    moderate,
  }
}
