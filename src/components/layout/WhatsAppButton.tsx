import { MessageCircle } from 'lucide-react'
import { WHATSAPP } from '../../data/site'

export function WhatsAppButton() {
  return <a className="floating-whatsapp" href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><MessageCircle fill="currentColor" /></a>
}
