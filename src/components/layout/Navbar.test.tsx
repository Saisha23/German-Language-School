import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Navbar } from './Navbar'

describe('mobile navigation controls', () => {
  it('lists homepage links in the requested section order and sends demo CTAs to the demo form', () => {
    render(<Navbar />)
    const navigation = within(screen.getByRole('navigation', { name: 'Main navigation' }))
    expect(navigation.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '#home', '#reviews', '#courses', '#demo', '#why', '#youtube', '#contact',
    ])
    expect(screen.getByRole('link', { name: /book a free demo/i })).toHaveAttribute('href', '#demo')
  })

  it('opens the navigation and closes it with Escape', async () => {
    const user = userEvent.setup()
    render(<Navbar />)
    const toggle = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('navigation')).toHaveClass('open')
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Open navigation' })).toHaveAttribute('aria-expanded', 'false')
  })
})
