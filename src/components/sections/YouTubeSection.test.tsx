import { fireEvent, render, screen } from '@testing-library/react'
import { domAnimation, LazyMotion } from 'framer-motion'
import { describe, expect, it } from 'vitest'
import { YouTubeSection } from './YouTubeSection'

describe('YouTube video cards', () => {
  it('shows thumbnail previews and only creates a privacy-enhanced iframe after Play', () => {
    render(<LazyMotion features={domAnimation}><YouTubeSection /></LazyMotion>)
    expect(document.querySelectorAll('.video-card')).toHaveLength(3)
    expect(document.querySelectorAll('.video-thumbnail')).toHaveLength(3)
    expect(document.querySelectorAll('iframe')).toHaveLength(0)
    expect(screen.getByRole('link', { name: /visit our youtube channel/i })).toHaveAttribute(
      'href',
      'https://youtube.com/@rashmipareektrehan6686?si=BZWhG1m6drXyH1Ed',
    )
    expect(document.querySelectorAll('.video-title b')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Play German Grammar' }))
    expect(document.querySelector('iframe')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/sqjVgANX8A4')
  })
})
