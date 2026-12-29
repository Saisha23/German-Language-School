import { m } from 'framer-motion'
import { Check, GraduationCap, MapPin, Monitor, Users } from 'lucide-react'
import { courses } from '../../data/site'
import { SectionTitle } from '../SectionTitle'

const formats = [
  [Users, 'Group Classes', 'Small batches, interactive sessions and personalised attention.'],
  [GraduationCap, 'One-to-One', 'Individual attention and a completely customised learning experience.'],
  [Monitor, 'Online Classes', 'Learn German conveniently from anywhere.'],
  [MapPin, 'Offline Classes', 'In-person sessions in Central Noida.'],
] as const

export function Courses() {
  return (
    <section id="courses" className="courses section">
      <div className="container">
        <SectionTitle eyebrow="CEFR Learning Pathway" title="A clear route to German fluency" text="Four structured levels, aligned with the Common European Framework of Reference for Languages." />
        <div className="course-grid">
          {courses.map((course, i) => (
            <m.article className={`course-card course-${i}`} key={course.level} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
              <div className="course-top"><span>{String(i + 1).padStart(2, '0')}</span><b>{course.level}</b></div>
              <h3>{course.title}</h3><p>{course.text}</p>
              <ul>{course.items.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul>
              <a href="#contact">Explore course <span aria-hidden="true">→</span></a>
            </m.article>
          ))}
        </div>
        <div className="formats">
          {formats.map(([Icon, title, text]) => <m.div className="format" key={title} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
            <Icon /><h3>{title}</h3><p>{text}</p>
          </m.div>)}
        </div>
        <div className="methodology">
          <div className="method-heading"><span>How you will learn</span><h3>Practice that turns knowledge into confidence.</h3></div>
          <div className="method-pills">{['Speaking & conversation', 'Grammar with detailed notes', 'Vocabulary building', 'Listening & reading', 'Writing & application'].map((pill, i) => <span key={pill}><b>0{i + 1}</b>{pill}</span>)}</div>
        </div>
      </div>
    </section>
  )
}
