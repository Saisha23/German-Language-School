export interface ContactDetails {
  name: string
  phone: string
  email: string
  age: string
  level: string
  mode: string
  message: string
}

export type ContactErrors = Partial<Record<keyof ContactDetails, string>>
const ageGroups = new Set(['School student', 'College student', 'Working professional', 'Other'])
const levels = new Set(['Complete beginner', 'A1', 'A2', 'B1', 'B2', 'Not sure'])
const modes = new Set(['Online', 'Offline', 'Unsure'])

export function validateContact(details: ContactDetails): ContactErrors {
  const errors: ContactErrors = {}
  if (!details.name.trim() || details.name.trim().length > 80) errors.name = 'Enter your name (up to 80 characters).'
  const phoneDigits = details.phone.replace(/\D/g, '')
  if (!/^\+?[\d ().-]+$/.test(details.phone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = 'Enter a valid phone number with 10–15 digits.'
  }
  if (details.email && (details.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(details.email))) {
    errors.email = 'Enter a valid email address.'
  }
  if (!ageGroups.has(details.age)) errors.age = 'Choose an age group.'
  if (!levels.has(details.level)) errors.level = 'Choose your current level.'
  if (!modes.has(details.mode)) errors.mode = 'Choose a preferred learning mode.'
  if (details.message.length > 1000) errors.message = 'Message must be 1,000 characters or fewer.'
  return errors
}

export function createWhatsAppUrl(details: ContactDetails): string {
  const message = [
    'Hello Rashmi, I would like to book a free demo class.',
    '',
    `Name: ${details.name.trim()}`,
    `Phone: ${details.phone.trim()}`,
    `Email: ${details.email.trim() || 'Not provided'}`,
    `Age group: ${details.age}`,
    `Current level: ${details.level}`,
    `Preferred mode: ${details.mode}`,
    `Message: ${details.message.trim() || 'Not provided'}`,
  ].join('\n')
  const url = new URL('https://wa.me/919811603711')
  url.searchParams.set('text', message)
  return url.toString()
}
