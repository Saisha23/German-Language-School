import { describe, expect, it } from 'vitest'
import { validateReviewDraft } from '../schemas/review'

describe('review draft validation before Supabase writes', () => {
  it('rejects invalid ratings and oversized text', () => {
    expect(validateReviewDraft({ name: 'Alex Example', rating: 5.5, text: 'A useful review here.' }).ok).toBe(false)
    expect(validateReviewDraft({ name: 'Alex Example', rating: 5, text: 'x'.repeat(2001) }).ok).toBe(false)
  })

  it('accepts a valid review without client-controlled identity or moderation fields', () => {
    expect(validateReviewDraft({ name: 'Alex Example', rating: 5, text: 'A useful review here.' })).toEqual({
      ok: true,
      value: { name: 'Alex Example', rating: 5, text: 'A useful review here.' },
    })
  })
})
