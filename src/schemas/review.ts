import { REVIEW_LIMITS, type ReviewDraft, type ReviewResult } from '../types/review'
const hasControlCharacters = (value: string, allowTextWhitespace = false) =>
  Array.from(value).some((character) => {
    const code = character.codePointAt(0) ?? 0
    return (code < 32 && !(allowTextWhitespace && [9, 10, 13].includes(code))) || code === 127
  })

export function validateReviewDraft(value: ReviewDraft): ReviewResult<ReviewDraft> {
  const { name, rating, text } = value
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > REVIEW_LIMITS.name || hasControlCharacters(name)) {
    return { ok: false, error: `Review names must be 2–${REVIEW_LIMITS.name} characters.` }
  }
  if (!Number.isInteger(rating) || typeof rating !== 'number' || rating < 1 || rating > 5) {
    return { ok: false, error: 'Review ratings must be whole numbers from 1 to 5.' }
  }
  if (typeof text !== 'string' || text.trim().length < 10 || text.length > REVIEW_LIMITS.text || hasControlCharacters(text, true)) {
    return { ok: false, error: `Review text must be 10–${REVIEW_LIMITS.text} characters.` }
  }
  return { ok: true, value: { name: name.trim(), rating, text: text.trim() } }
}
