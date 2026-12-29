import { useState } from 'react'
import { m } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { faqs } from '../../data/site'
import { SectionTitle } from '../SectionTitle'

export function FAQ() {
  const [open, setOpen] = useState<number>(0)
  return <section className="faq section"><div className="container faq-layout">
    <SectionTitle eyebrow="Good to know" title="Frequently asked questions" />
    <div className="accordion">{faqs.map(([question, answer], index) => <div className={open === index ? 'faq-item open' : 'faq-item'} key={question}>
      <button id={`faq-button-${index}`} aria-controls={`faq-answer-${index}`} onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index}>
        <span>{String(index + 1).padStart(2, '0')}</span><b>{question}</b><ChevronDown aria-hidden="true" />
      </button>
      {open === index && <m.p id={`faq-answer-${index}`} role="region" aria-labelledby={`faq-button-${index}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>{answer}</m.p>}
    </div>)}</div>
  </div></section>
}
