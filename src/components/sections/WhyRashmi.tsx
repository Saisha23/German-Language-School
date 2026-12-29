import { m } from 'framer-motion'
import { Award, BookOpen, GraduationCap, Languages, MessageCircle, Quote, Users } from 'lucide-react'

const items = [
  [Award, 'B2 Certified', 'B2 certified from Goethe-Institut, London.'],
  [BookOpen, '7+ Years Experience', 'Over seven years of German language teaching experience.'],
  [Languages, 'Real-World Experience', 'Lived in a German-speaking country and used German in everyday situations.'],
  [Users, 'Personal Attention', 'Small batches and individual coaching.'],
  [GraduationCap, 'Structured Learning', 'Detailed grammar notes, vocabulary resources and organised material.'],
  [MessageCircle, 'Student-Centred', 'Practical communication skills and confidence are always the focus.'],
] as const

export function WhyRashmi() {
  return <section id="why" className="why section"><div className="container why-layout">
    <m.div className="why-quote" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
      <span className="eyebrow">Why Learn With Rashmi</span><Quote size={42} strokeWidth={1} />
      <blockquote>Learning German is more than memorising words. It is about developing the confidence to communicate, discovering new cultures and opening doors to opportunities around the world.</blockquote>
    </m.div>
    <div className="why-grid">{items.map(([Icon, title, text]) => <m.article key={title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
      <Icon /><h3>{title}</h3><p>{text}</p>
    </m.article>)}</div>
  </div></section>
}
