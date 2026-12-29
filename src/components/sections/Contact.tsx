import { useRef, useState, type FormEvent } from 'react'
import { ArrowRight, MapPin, MessageCircle, Monitor, Phone } from 'lucide-react'
import { WHATSAPP } from '../../data/site'
import { createWhatsAppUrl, validateContact, type ContactDetails, type ContactErrors } from '../../utils/contact'

const initialValues: ContactDetails = { name: '', phone: '', email: '', age: '', level: '', mode: '', message: '' }

export function BookDemo() {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<ContactErrors>({})
  const errorRef = useRef<HTMLDivElement>(null)
  const update = (key: keyof ContactDetails, value: string) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validation = validateContact(values)
    setErrors(validation)
    if (Object.keys(validation).length) {
      requestAnimationFrame(() => errorRef.current?.focus())
      return
    }
    window.open(createWhatsAppUrl(values), '_blank', 'noopener,noreferrer')
  }
  return <section id="demo" className="contact demo section"><div className="container demo-layout">
    <form className="contact-form" onSubmit={submit} noValidate>
      <h3>Book a free demo</h3>
      {Object.keys(errors).length > 0 && <div ref={errorRef} className="form-error" role="alert" tabIndex={-1}>Please review the highlighted fields and correct the errors.</div>}
      <div className="form-grid">
        <label htmlFor="contact-name">Full Name *<input id="contact-name" autoComplete="name" maxLength={80} value={values.name} onChange={(event) => update('name', event.target.value)} placeholder="Your name" aria-required="true" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'error-name' : undefined} />{errors.name && <small id="error-name" className="field-error">{errors.name}</small>}</label>
        <label htmlFor="contact-phone">Phone Number *<input id="contact-phone" type="tel" autoComplete="tel" maxLength={24} value={values.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+91" aria-required="true" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'error-phone' : undefined} />{errors.phone && <small id="error-phone" className="field-error">{errors.phone}</small>}</label>
        <label htmlFor="contact-email">Email Address<input id="contact-email" type="email" autoComplete="email" maxLength={254} value={values.email} onChange={(event) => update('email', event.target.value)} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'error-email' : undefined} />{errors.email && <small id="error-email" className="field-error">{errors.email}</small>}</label>
        <label htmlFor="contact-age">Age Group *<select id="contact-age" value={values.age} onChange={(event) => update('age', event.target.value)} aria-required="true" aria-invalid={Boolean(errors.age)}><option value="">Select</option><option>School student</option><option>College student</option><option>Working professional</option><option>Other</option></select>{errors.age && <small className="field-error">{errors.age}</small>}</label>
        <label htmlFor="contact-level">Current German Level *<select id="contact-level" value={values.level} onChange={(event) => update('level', event.target.value)} aria-required="true" aria-invalid={Boolean(errors.level)}><option value="">Select</option><option>Complete beginner</option><option>A1</option><option>A2</option><option>B1</option><option>B2</option><option>Not sure</option></select>{errors.level && <small className="field-error">{errors.level}</small>}</label>
        <label htmlFor="contact-mode">Preferred Learning Mode *<select id="contact-mode" value={values.mode} onChange={(event) => update('mode', event.target.value)} aria-required="true" aria-invalid={Boolean(errors.mode)}><option value="">Select</option><option>Online</option><option>Offline</option><option>Unsure</option></select>{errors.mode && <small className="field-error">{errors.mode}</small>}</label>
      </div>
      <label htmlFor="contact-message">Message<textarea id="contact-message" rows={4} maxLength={1000} value={values.message} onChange={(event) => update('message', event.target.value)} placeholder="Tell us about your learning goals" aria-invalid={Boolean(errors.message)} />{errors.message && <small className="field-error">{errors.message}</small>}</label>
      <button className="button primary" type="submit">Continue to WhatsApp <ArrowRight size={18} /></button>
      <small className="form-note">Your enquiry opens in WhatsApp. It is sent only when you press Send.</small>
    </form>
  </div></section>
}

export function Contact() {
  return <section id="contact" className="contact section"><div className="container contact-details-layout">
    <div className="contact-info"><span className="eyebrow">Start Learning</span><h2>Ready to Begin Your German Learning Journey?</h2><p>Take the first step towards learning German. Get in touch and book your free demo class.</p>
      <div className="contact-details">
        <a href="tel:+919811603711"><Phone /><span><small>Phone</small><b>+91 9811603711</b></span></a>
        <div><MapPin /><span><small>Location</small><b>Central Noida, India</b></span></div>
        <div><Monitor /><span><small>Class Modes</small><b>Online & Offline</b></span></div>
      </div>
      <a className="button whatsapp" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><MessageCircle /> Chat on WhatsApp</a>
    </div>
  </div></section>
}
