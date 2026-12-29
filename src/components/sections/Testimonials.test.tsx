import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Testimonials } from './Testimonials'
import { useAuth } from '../../contexts/useAuth'
import { useReviews } from '../../hooks/useReviews'
import { AuthCallbackPage } from '../reviews/AuthCallbackPage'
import { AuthPanel } from '../reviews/AuthPanel'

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

function renderTestimonials(role: 'user' | 'admin' | null, userId?: string) {
  vi.mocked(useAuth).mockReturnValue({
    user: userId ? { id: userId, email: 'learner@example.com' } as never : null,
    role,
    loading: false,
    configured: true,
    error: '',
    notice: '',
    signIn: vi.fn(),
    signUp: vi.fn(),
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
  return render(<LazyMotion features={domAnimation}><Testimonials /></LazyMotion>)
}

describe('review control visibility (database RLS remains authoritative)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requires sign-in before review submission', () => {
    renderTestimonials(null)
    expect(screen.getByRole('button', { name: 'Write a review' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /hide/i })).not.toBeInTheDocument()
  })

  describe('sign-in password recovery entry point', () => {
    it('shows an email form and requests a reset link', async () => {
      const requestPasswordReset = vi.fn().mockResolvedValue(true)
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        role: null,
        loading: false,
        configured: true,
        error: '',
        notice: '',
        signIn: vi.fn(),
        signUp: vi.fn(),
        requestPasswordReset,
        updatePassword: vi.fn(),
        recoveryReady: false,
        recoveryError: '',
        signOut: vi.fn(),
      })
      const { container } = render(<AuthPanel />)
      fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
      fireEvent.change(screen.getByRole('textbox', { name: 'Email address' }), { target: { value: 'learner@example.com' } })
      fireEvent.submit(container.querySelector('form')!)

      await waitFor(() => expect(requestPasswordReset).toHaveBeenCalledWith('learner@example.com'))
    })

    it('collects a name, email and password when creating an account', async () => {
      const signUp = vi.fn().mockResolvedValue(true)
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        role: null,
        loading: false,
        configured: true,
        error: '',
        notice: '',
        signIn: vi.fn(),
        signUp,
        requestPasswordReset: vi.fn(),
        updatePassword: vi.fn(),
        recoveryReady: false,
        recoveryError: '',
        signOut: vi.fn(),
      })
      const { container } = render(<AuthPanel />)
      fireEvent.click(screen.getByRole('tab', { name: 'Create account' }))
      fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'New Learner' } })
      fireEvent.change(screen.getByRole('textbox', { name: 'Email address' }), { target: { value: 'learner@example.com' } })
      fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'long-enough-password' } })
      fireEvent.submit(container.querySelector('form')!)

      await waitFor(() => expect(signUp).toHaveBeenCalledWith('New Learner', 'learner@example.com', 'long-enough-password'))
    })
  })

  describe('email verification callback', () => {
    it('confirms the verified account and lets the user continue to sign in', async () => {
      const signOut = vi.fn().mockResolvedValue(true)
      const continueToSignIn = vi.fn()
      vi.mocked(useAuth).mockReturnValue({
        user: { id: 'learner-1', email: 'learner@example.com', email_confirmed_at: '2026-12-29T00:00:00.000Z' } as never,
        role: 'user',
        loading: false,
        configured: true,
        error: '',
        notice: '',
        signIn: vi.fn(),
        signUp: vi.fn(),
        requestPasswordReset: vi.fn(),
        updatePassword: vi.fn(),
        recoveryReady: false,
        recoveryError: '',
        signOut,
      })
      render(<AuthCallbackPage onContinueToSignIn={continueToSignIn} />)

      expect(screen.getByRole('heading', { name: 'Email verified' })).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Continue to sign in' }))
      expect(signOut).toHaveBeenCalledOnce()
      expect(continueToSignIn).toHaveBeenCalledOnce()
    })

    it('reports an unavailable verification session instead of treating it as success', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        role: null,
        loading: false,
        configured: true,
        error: '',
        notice: '',
        signIn: vi.fn(),
        signUp: vi.fn(),
        requestPasswordReset: vi.fn(),
        updatePassword: vi.fn(),
        recoveryReady: false,
        recoveryError: '',
        signOut: vi.fn(),
      })
      render(<AuthCallbackPage onContinueToSignIn={vi.fn()} />)
      expect(screen.getByRole('alert')).toHaveTextContent('invalid or expired')
      expect(screen.queryByRole('heading', { name: 'Email verified' })).not.toBeInTheDocument()
    })
  })

  it('shows regular users editing controls only on their own reviews', () => {
    renderTestimonials('user', 'user-1')
    expect(screen.getAllByRole('button', { name: /edit/i })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: /delete/i })).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /hide/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /restore/i })).not.toBeInTheDocument()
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
      signIn: vi.fn(),
      signUp: vi.fn(),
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
