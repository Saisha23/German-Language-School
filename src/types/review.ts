export interface ReviewDraft {
  name: string
  rating: number
  text: string
}

export type ReviewResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string }

export const REVIEW_LIMITS = {
  name: 80,
  text: 2000,
} as const
