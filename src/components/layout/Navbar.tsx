import { useEffect, useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'

const links = [
  ['Home', 'home'], ['Reviews', 'reviews'], ['Courses & Classes', 'courses'], ['Book a Demo', 'demo'],
  ['Why Learn', 'why'], ['YouTube', 'youtube'], ['Contact', 'contact'],
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])
  return (
    <header className={scrolled ? 'navbar scrolled' : 'navbar'}>
      <a className="brand" href="#home" aria-label="German Language School home">
        <span className="brand-mark">DE</span>
        <span><strong>German Language</strong><small>School</small></span>
      </a>
      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation" id="site-navigation">
        {links.map(([label, id]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}
      </nav>
      <a className="nav-cta" href="#demo">Book a free demo <ArrowRight size={16} /></a>
      <button className="menu-button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="site-navigation">
        {open ? <X /> : <Menu />}
      </button>
    </header>
  )
}
