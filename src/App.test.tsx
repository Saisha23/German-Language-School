import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('./components/layout/Navbar', () => ({ Navbar: () => null }))
vi.mock('./components/layout/Footer', () => ({ Footer: () => null }))
vi.mock('./components/layout/WhatsAppButton', () => ({ WhatsAppButton: () => null }))
vi.mock('./components/sections/Hero', () => ({ Hero: () => <section id="home" /> }))
vi.mock('./components/sections/Testimonials', () => ({ Testimonials: () => <section id="reviews" /> }))
vi.mock('./components/sections/Courses', () => ({ Courses: () => <section id="courses" /> }))
vi.mock('./components/sections/Contact', () => ({
  BookDemo: () => <section id="demo" />,
  Contact: () => <section id="contact" />,
}))
vi.mock('./components/sections/WhyRashmi', () => ({ WhyRashmi: () => <section id="why" /> }))
vi.mock('./components/sections/YouTubeSection', () => ({ YouTubeSection: () => <section id="youtube" /> }))
vi.mock('./components/sections/Audience', () => ({ Audience: () => <section id="audience" /> }))
vi.mock('./components/sections/FAQ', () => ({ FAQ: () => <section id="faq" /> }))

describe('homepage section order', () => {
  it('renders the requested sections in sequence and preserves the other homepage sections', () => {
    window.history.replaceState({}, '', '/')
    render(<App />)

    const sections = Array.from(screen.getByRole('main').children)
    expect(sections.map((section) => section.id)).toEqual([
      'home', 'reviews', 'courses', 'demo', 'why', 'youtube', 'contact', 'audience', 'faq',
    ])
  })
})
