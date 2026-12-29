import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Award, Languages, Monitor, Star } from 'lucide-react'
import { OPEN_REVIEW_FORM_EVENT } from '../../utils/reviewEvents'

export function Hero() {
  const reducedMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 700], [0, 90])
  return (
    <section id="home" className="hero">
      <div className="hero-grid">
        <div className="hero-copy">
          <m.span className="hero-kicker" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>German Language School · Central Noida</m.span>
          <m.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.7 }}>
            Unlock the <em>Power</em><br />of German.
          </m.h1>
          <m.p className="hero-lead" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            Learn German. Expand Your Horizons. Build Your Future.
          </m.p>
          <m.p className="hero-description" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.38 }}>
            Engaging, expert-led classes for students, university aspirants, working professionals and language enthusiasts.
          </m.p>
          <m.div className="hero-actions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.48 }}>
            <a className="button primary" href="#demo">Book Your Free Demo <ArrowRight size={18} /></a>
            <a className="button secondary" href="#courses">Explore Courses</a>
            <a className="button secondary hero-review-cta" href="#reviews" onClick={() => window.dispatchEvent(new Event(OPEN_REVIEW_FORM_EVENT))}>
              <Star size={16} fill="currentColor" /> Write a Review
            </a>
          </m.div>
          <m.div className="hero-proof" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.62 }}>
            <div><Award /><span><b>B2 Certified</b><small>Goethe-Institut, London</small></span></div>
            <div><Languages /><span><b>7+ Years</b><small>Teaching experience</small></span></div>
            <div><Monitor /><span><b>Online & Offline</b><small>Flexible class modes</small></span></div>
          </m.div>
        </div>
        <div className="hero-visual">
          <m.div className="arch-card" initial={{ opacity: 0, scale: 0.94, x: 40 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: 0.9 }}>
            <img
              src="https://images.unsplash.com/photo-1560969184-10fe8719e047?auto=format&fit=crop&w=960&q=78&fm=webp"
              srcSet="https://images.unsplash.com/photo-1560969184-10fe8719e047?auto=format&fit=crop&w=640&q=75&fm=webp 640w, https://images.unsplash.com/photo-1560969184-10fe8719e047?auto=format&fit=crop&w=960&q=78&fm=webp 960w, https://images.unsplash.com/photo-1560969184-10fe8719e047?auto=format&fit=crop&w=1440&q=80&fm=webp 1440w"
              sizes="(max-width: 700px) 84vw, (max-width: 1020px) 40vw, 36vw"
              width="960" height="1200" alt="Historic Berlin architecture with a German-inspired city view"
              loading="eager" fetchPriority="high" decoding="async"
            />
            <div className="arch-caption"><span>BERLIN</span><b>52.5200° N</b></div>
          </m.div>
          <m.div className="floating-word word-one" animate={reducedMotion ? undefined : { y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 4 }}>Guten Tag</m.div>
          <m.div className="floating-word word-two" animate={reducedMotion ? undefined : { y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 5 }}>Willkommen</m.div>
          <m.div className="hero-monogram" style={{ y: reducedMotion ? 0 : y }}>D<br />E</m.div>
        </div>
      </div>
      <div className="hero-marquee"><span>SPRECHEN · VERSTEHEN · SCHREIBEN ·</span><span>SPRECHEN · VERSTEHEN · SCHREIBEN ·</span></div>
    </section>
  )
}
