import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BookDemo, Contact } from './Contact'

describe('contact form', () => {
  it('announces required field errors without opening WhatsApp', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const user = userEvent.setup()
    render(<BookDemo />)
    expect(document.getElementById('demo')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /continue to whatsapp/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Please review the highlighted fields')
    expect(screen.getByLabelText(/Full Name/)).toHaveAttribute('aria-invalid', 'true')
    expect(open).not.toHaveBeenCalled()
  })

  it('opens a prefilled WhatsApp enquiry after valid input', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const user = userEvent.setup()
    render(<BookDemo />)
    fireEvent.change(screen.getByLabelText(/Full Name/), { target: { value: 'Alex Example' } })
    fireEvent.change(screen.getByLabelText(/Phone Number/), { target: { value: '+91 9811603711' } })
    fireEvent.change(screen.getByLabelText(/Email Address/), { target: { value: 'alex@example.com' } })
    await user.selectOptions(screen.getByLabelText(/Age Group/), 'College student')
    await user.selectOptions(screen.getByLabelText(/Current German Level/), 'A1')
    await user.selectOptions(screen.getByLabelText(/Preferred Learning Mode/), 'Online')
    await user.click(screen.getByRole('button', { name: /continue to whatsapp/i }))
    expect(open).toHaveBeenCalledWith(expect.stringContaining('wa.me/919811603711'), '_blank', 'noopener,noreferrer')
  })

  it('keeps contact details and the direct WhatsApp action in the Contact section', () => {
    render(<Contact />)
    expect(document.getElementById('contact')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /chat on whatsapp/i })).toHaveAttribute('target', '_blank')
    expect(screen.getByText('Central Noida, India')).toBeInTheDocument()
  })
})
