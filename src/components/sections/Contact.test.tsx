import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Contact } from './Contact'

describe('contact form', () => {
  it('announces required field errors without opening WhatsApp', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const user = userEvent.setup()
    render(<Contact />)
    await user.click(screen.getByRole('button', { name: /continue to whatsapp/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Please review the highlighted fields')
    expect(screen.getByLabelText(/Full Name/)).toHaveAttribute('aria-invalid', 'true')
    expect(open).not.toHaveBeenCalled()
  })

  it('opens a prefilled WhatsApp enquiry after valid input', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const user = userEvent.setup()
    render(<Contact />)
    fireEvent.change(screen.getByLabelText(/Full Name/), { target: { value: 'Alex Example' } })
    fireEvent.change(screen.getByLabelText(/Phone Number/), { target: { value: '+91 9811603711' } })
    fireEvent.change(screen.getByLabelText(/Email Address/), { target: { value: 'alex@example.com' } })
    await user.selectOptions(screen.getByLabelText(/Age Group/), 'College student')
    await user.selectOptions(screen.getByLabelText(/Current German Level/), 'A1')
    await user.selectOptions(screen.getByLabelText(/Preferred Learning Mode/), 'Online')
    await user.click(screen.getByRole('button', { name: /continue to whatsapp/i }))
    expect(open).toHaveBeenCalledWith(expect.stringContaining('wa.me/919811603711'), '_blank', 'noopener,noreferrer')
  })
})
