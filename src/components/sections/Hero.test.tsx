import { fireEvent, render, screen } from '@testing-library/react'
import { domAnimation, LazyMotion } from 'framer-motion'
import { describe, expect, it, vi } from 'vitest'
import { Hero } from './Hero'
import { OPEN_REVIEW_FORM_EVENT } from '../../utils/reviewEvents'

describe('hero calls to action', () => {
  it('links to Reviews and requests the existing review form', () => {
    const requestReviewForm = vi.fn()
    window.addEventListener(OPEN_REVIEW_FORM_EVENT, requestReviewForm)
    render(<LazyMotion features={domAnimation}><Hero /></LazyMotion>)

    const writeReview = screen.getByRole('link', { name: /write a review/i })
    expect(writeReview).toHaveAttribute('href', '#reviews')
    fireEvent.click(writeReview)

    expect(requestReviewForm).toHaveBeenCalledOnce()
    window.removeEventListener(OPEN_REVIEW_FORM_EVENT, requestReviewForm)
    window.history.replaceState({}, '', '/')
  })
})
