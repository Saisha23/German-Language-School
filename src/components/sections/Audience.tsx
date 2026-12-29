import { m } from 'framer-motion'
import { SectionTitle } from '../SectionTitle'

const groups = [
  ['01', 'School Students', 'Build a strong foundation and explore future study opportunities.'],
  ['02', 'College Students', 'Prepare for higher education, exchange programmes and university admissions.'],
  ['03', 'Working Professionals', 'Develop professional communication for international careers.'],
  ['04', 'Beginners & Enthusiasts', 'Start from the basics and discover the joy of a new language.'],
]

export function Audience() {
  return <section className="audience section"><div className="container">
    <SectionTitle eyebrow="For every learner" title="Who can learn German?" />
    <div className="audience-grid">{groups.map(([num, title, text]) => <m.article key={num} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}><span>{num}</span><h3>{title}</h3><p>{text}</p></m.article>)}</div>
  </div></section>
}
