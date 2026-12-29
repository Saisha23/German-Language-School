import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Testimonials } from './Testimonials'
import { useAuth } from '../../contexts/useAuth'
import { useReviews } from '../../hooks/useReviews'
import { AuthPanel } from '../reviews/AuthPanel'
import { OPEN_REVIEW_FORM_EVENT } from '../../utils/reviewEvents'

vi.mock('../../contexts/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../../hooks/useReviews', () => ({ useReviews: vi.fn() }))

const firstReview = {
  id: 'review-1',
  user_id: 'user-1',
  name: 'Learner One',
  rating: 5,
  text: 'A published review from learner one.',
  status: 'published' as const,
  created_at: '2026-12-20T10:00:00.000Z',
  updated_at: '2026-12-20T10:00:00.000Z',
}
const secondReview = { ...firstReview, id: 'review-2', user_id: 'user-2', name: 'Learner Two', text: 'Another published review from learner two.' }

function renderTestimonials(role: 'user' | 'admin' | null, userId?: string, ensureVisitorSession = vi.fn().mockResolvedValue(true), authError = '', authLoading = false, isAnonymous = false) {
  vi.mocked(useAuth).mockReturnValue({
    user: userId ? { id: userId, email: 'learner@example.com', is_anonymous: isAnonymous } as never : null,
    role,
    loading: authLoading,
    configured: true,
    error: authError,
    notice: '',
    ensureVisitorSession,
    signIn: vi.fn(),
    requestPasswordReset: vi.fn(),
    updatePassword: vi.fn(),
    recoveryReady: false,
    recoveryError: '',
    signOut: vi.fn(),
  })
  vi.mocked(useReviews).mockReturnValue({
    reviews: [firstReview, secondReview],
    loading: false,
    busy: false,
    error: '',
    notice: '',
    refresh: vi.fn(),
    submit: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    moderate: vi.fn(),
  })
  return { ...render(<LazyMotion features={domAnimation}><Testimonials /></LazyMotion>), ensureVisitorSession }
}

describe('review control visibility (database RLS remains authoritative)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('opens, closes and reopens the form while the anonymous session is still preparing', async () => {
    const { ensureVisitorSession } = renderTestimonials(null, undefined, undefined, '', true)
    const writeButton = screen.getByRole('button', { name: 'Write a review' })
    expect(writeButton).toBeEnabled()
    expect(screen.queryByText('Administrator sign in')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument()
    expect(screen.queryByText(/sign in to be the first/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /hide/i })).not.toBeInTheDocument()

    await userEvent.click(writeButton)

    expect(await screen.findByRole('dialog', { name: 'Write a review' })).toBeInTheDocument()
    expect(screen.getByText(/You can fill out the form while it connects/)).toBeInTheDocument()
    expect(ensureVisitorSession).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
    expect(screen.queryByRole('dialog', { name: 'Write a review' })).not.toBeInTheDocument()

    await userEvent.click(writeButton)
    expect(await screen.findByRole('dialog', { name: 'Write a review' })).toBeInTheDocument()
  })

  it('shows visitor-session errors and offers a retry inside the form', async () => {
    const ensureVisitorSession = vi.fn().mockResolvedValue(false)
    renderTestimonials(null, undefined, ensureVisitorSession, 'Anonymous sign-ins are disabled')
    await userEvent.click(screen.getByRole('button', { name: 'Write a review' }))

    expect(await screen.findByRole('button', { name: 'Retry secure connection' })).toBeInTheDocument()
    expect(screen.getAllByRole('alert').some((alert) => alert.textContent?.includes('Anonymous sign-ins are disabled'))).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Retry secure connection' }))
    expect(ensureVisitorSession).toHaveBeenCalledTimes(2)
  })

  it('opens the existing form after the Hero CTA scroll finishes', async () => {
    const ensureVisitorSession = vi.fn().mockResolvedValue(true)
    renderTestimonials(null, undefined, ensureVisitorSession)

    act(() => {
      window.dispatchEvent(new Event(OPEN_REVIEW_FORM_EVENT))
      document.dispatchEvent(new Event('scrollend'))
    })

    expect(await screen.findByRole('dialog', { name: 'Write a review' })).toBeInTheDocument()
    expect(ensureVisitorSession).toHaveBeenCalledOnce()
  })

  describe('administrator access', () => {
    it('keeps the admin login collapsed for anonymous visitors', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: { id: 'visitor-1', is_anonymous: true } as never,
        role: 'user',
        loading: false,
        configured: true,
        error: '',
        notice: '',
        ensureVisitorSession: vi.fn().mockResolvedValue(true),
        signIn: vi.fn(),
        requestPasswordReset: vi.fn(),
        updatePassword: vi.fn(),
        recoveryReady: false,
        recoveryError: '',
        signOut: vi.fn(),
      })
      render(<AuthPanel />)
      expect(screen.getByText('Administrator sign in')).toBeInTheDocument()
      expect(screen.getByLabelText('Email address')).not.toBeVisible()
      expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
    })

    it('allows the administrator to sign in with the existing password interface', async () => {
      const signIn = vi.fn().mockResolvedValue(true)
      vi.mocked(useAuth).mockReturnValue({
        user: { id: 'visitor-1', is_anonymous: true } as never,
        role: 'user',
        loading: false,
        configured: true,
        error: '',
        notice: '',
        ensureVisitorSession: vi.fn().mockResolvedValue(true),
        signIn,
        requestPasswordReset: vi.fn(),
        updatePassword: vi.fn(),
        recoveryReady: false,
        recoveryError: '',
        signOut: vi.fn(),
      })
      const { container } = render(<AuthPanel />)
      await userEvent.click(screen.getByText('Administrator sign in'))
      fireEvent.change(screen.getByRole('textbox', { name: 'Email address' }), { target: { value: 'admin@example.com' } })
      fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'long-enough-password' } })
      fireEvent.submit(container.querySelector('form')!)

      await waitFor(() => expect(signIn).toHaveBeenCalledWith('admin@example.com', 'long-enough-password'))
    })

    it('shows an email form and requests a reset link', async () => {
      const requestPasswordReset = vi.fn().mockResolvedValue(true)
      vi.mocked(useAuth).mockReturnValue({
        user: { id: 'visitor-1', is_anonymous: true } as never,
        role: 'user',
        loading: false,
        configured: true,
        error: '',
        notice: '',
        ensureVisitorSession: vi.fn().mockResolvedValue(true),
        signIn: vi.fn(),
        requestPasswordReset,
        updatePassword: vi.fn(),
        recoveryReady: false,
        recoveryError: '',
        signOut: vi.fn(),
      })
      const { container } = render(<AuthPanel />)
      await userEvent.click(screen.getByText('Administrator sign in'))
      fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
      fireEvent.change(screen.getByRole('textbox', { name: 'Email address' }), { target: { value: 'learner@example.com' } })
      fireEvent.submit(container.querySelector('form')!)

      await waitFor(() => expect(requestPasswordReset).toHaveBeenCalledWith('learner@example.com'))
    })
  })

  it('shows regular users editing controls only on their own reviews', () => {
    renderTestimonials('user', 'user-1')
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /hide/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /restore/i })).not.toBeInTheDocument()
  })

  it('does not show management controls to an anonymous visitor even if a stale admin role is present', () => {
    renderTestimonials('admin', 'visitor-1', undefined, '', false, true)
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /hide|restore/i })).not.toBeInTheDocument()
  })

  it('does not show admin controls until an authenticated session and admin profile are both present', () => {
    renderTestimonials('admin')
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /hide|restore/i })).not.toBeInTheDocument()
  })

  it('shows moderation controls on every review only for admin profiles', async () => {
    const user = userEvent.setup()
    renderTestimonials('admin', 'admin-1')
    expect(screen.getAllByRole('button', { name: /edit/i })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: /delete/i })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: /hide/i })).toHaveLength(2)
    await user.click(screen.getAllByRole('button', { name: /hide/i })[0])
    expect(vi.mocked(useReviews).mock.results[0].value.moderate).toHaveBeenCalledWith('review-1', 'hidden')
  })

  it('lets administrators restore a hidden review', () => {
    const hidden = { ...firstReview, status: 'hidden' as const }
    vi.mocked(useAuth).mockReturnValue({
      user: { id: 'admin-1', email: 'admin@example.com' } as never,
      role: 'admin',
      loading: false,
      configured: true,
      error: '',
      notice: '',
      ensureVisitorSession: vi.fn().mockResolvedValue(true),
      signIn: vi.fn(),
      requestPasswordReset: vi.fn(),
      updatePassword: vi.fn(),
      recoveryReady: false,
      recoveryError: '',
      signOut: vi.fn(),
    })
    vi.mocked(useReviews).mockReturnValue({
      reviews: [hidden], loading: false, busy: false, error: '', notice: '',
      refresh: vi.fn(), submit: vi.fn(), update: vi.fn(), remove: vi.fn(), moderate: vi.fn(),
    })
    render(<LazyMotion features={domAnimation}><Testimonials /></LazyMotion>)
    expect(screen.getByRole('button', { name: /restore/i })).toBeInTheDocument()
  })
})
