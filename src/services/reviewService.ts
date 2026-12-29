import type { SupabaseClient } from '@supabase/supabase-js'
import { validateReviewDraft } from '../schemas/review'
import type { Database, ReviewRow, ReviewStatus } from '../types/database'
import type { ReviewDraft, ReviewResult } from '../types/review'

export async function fetchReviews(client: SupabaseClient<Database>): Promise<ReviewResult<ReviewRow[]>> {
  const { data, error } = await client
    .from('reviews')
    .select('id,user_id,name,rating,text,status,created_at,updated_at')
    .order('created_at', { ascending: false })
  if (error) return { ok: false, error: error.message }
  return { ok: true, value: data }
}

export async function createReview(client: SupabaseClient<Database>, draft: ReviewDraft): Promise<ReviewResult<ReviewRow>> {
  const valid = validateReviewDraft(draft)
  if (!valid.ok) return valid
  const { data, error } = await client
    .from('reviews')
    .insert(valid.value)
    .select('id,user_id,name,rating,text,status,created_at,updated_at')
    .single()
  if (error) return { ok: false, error: error.message }
  return { ok: true, value: data }
}

export async function editReview(client: SupabaseClient<Database>, id: string, draft: ReviewDraft): Promise<ReviewResult<ReviewRow>> {
  const valid = validateReviewDraft(draft)
  if (!valid.ok) return valid
  const { data, error } = await client
    .from('reviews')
    .update(valid.value)
    .eq('id', id)
    .select('id,user_id,name,rating,text,status,created_at,updated_at')
    .single()
  if (error) return { ok: false, error: error.message }
  return { ok: true, value: data }
}

export async function setReviewStatus(client: SupabaseClient<Database>, id: string, status: ReviewStatus): Promise<ReviewResult<ReviewRow>> {
  const { data, error } = await client
    .from('reviews')
    .update({ status })
    .eq('id', id)
    .select('id,user_id,name,rating,text,status,created_at,updated_at')
    .single()
  if (error) return { ok: false, error: error.message }
  return { ok: true, value: data }
}

export async function deleteReview(client: SupabaseClient<Database>, id: string): Promise<ReviewResult<null>> {
  const { error } = await client.from('reviews').delete().eq('id', id)
  if (error) return { ok: false, error: error.message }
  return { ok: true, value: null }
}
