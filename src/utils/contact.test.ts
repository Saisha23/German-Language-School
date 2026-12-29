import { describe, expect, it } from 'vitest'
import { createWhatsAppUrl, validateContact, type ContactDetails } from './contact'

const valid: ContactDetails = {
  name: 'Alex Example',
  phone: '+91 98116 03711',
  email: 'alex@example.com',
  age: 'College student',
  level: 'A1',
  mode: 'Online',
  message: 'I would like to learn.',
}

describe('contact form validation and WhatsApp links', () => {
  it('rejects invalid phone, email, age group, and excessive message input', () => {
    const errors = validateContact({ ...valid, phone: '1234', email: 'invalid', age: 'unknown', message: 'x'.repeat(1001) })
    expect(errors.phone).toBeDefined()
    expect(errors.email).toBeDefined()
    expect(errors.age).toBeDefined()
    expect(errors.message).toBeDefined()
  })

  it('builds an encoded WhatsApp URL without losing punctuation or line breaks', () => {
    const url = new URL(createWhatsAppUrl({ ...valid, name: 'Alex & Sam', message: 'A1\nPlease call!' }))
    expect(url.origin + url.pathname).toBe('https://wa.me/919811603711')
    expect(url.searchParams.get('text')).toContain('Name: Alex & Sam')
    expect(url.searchParams.get('text')).toContain('A1\nPlease call!')
  })
})
