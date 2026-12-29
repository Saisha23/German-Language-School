import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../../contexts/useAuth'
import { ResetPasswordPage } from './ResetPasswordPage'

vi.mock('../../contexts/useAuth', () => ({ useAuth: vi.fn() }))

const updatePassword = vi.fn()
const returnToSignIn = vi.fn()

afterEach(() => vi.useRealTimers())

function renderResetPage(recoveryReady = true, recoveryError = '') {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 'learner-1', email: 'learner@example.com' } as never,
    role: 'user',
    loading: false,
    configured: true,
    error: '',
    notice: '',
    ensureVisitorSession: vi.fn().mockResolvedValue(true),
    signIn: vi.fn(),
    requestPasswordReset: vi.fn(),
    updatePassword,
    recoveryReady,
    recoveryError,
    signOut: vi.fn(),
  })
  return render(<ResetPasswordPage onReturnToSignIn={returnToSignIn} />)
}

describe('password reset page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
    updatePassword.mockResolvedValue(true)
  })

  it('rejects mismatched confirmation without calling Supabase', () => {
    renderResetPage()
    fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'long-enough-password' } })
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'different-password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))

    expect(screen.getByRole('alert')).toHaveTextContent('The passwords do not match.')
    expect(updatePassword).not.toHaveBeenCalled()
  })

  it('enforces the minimum password length', () => {
    renderResetPage()
    fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'short-pass' } })
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'short-pass' } })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Password must be 12–72 characters.')
    expect(updatePassword).not.toHaveBeenCalled()
  })

  it('blocks invalid recovery links', () => {
    renderResetPage(false, 'This password recovery link is invalid or has expired.')
    expect(screen.getByRole('heading', { name: 'Reset link unavailable' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('invalid or has expired')
    expect(screen.queryByLabelText('New password')).not.toBeInTheDocument()
  })

  it('updates the password and redirects to sign-in after success', async () => {
    vi.useFakeTimers()
    renderResetPage()
    fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'long-enough-password' } })
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'long-enough-password' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Update password' }))
      await Promise.resolve()
    })

    expect(updatePassword).toHaveBeenCalledWith('long-enough-password')
    expect(screen.getByRole('status')).toHaveTextContent('Your password has been updated.')
    act(() => { vi.advanceTimersByTime(1800) })
    expect(returnToSignIn).toHaveBeenCalledOnce()
  })
})
