import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion'
import { Audience } from './components/sections/Audience'
import { Contact } from './components/sections/Contact'
import { Courses } from './components/sections/Courses'
import { FAQ } from './components/sections/FAQ'
import { Hero } from './components/sections/Hero'
import { Testimonials } from './components/sections/Testimonials'
import { WhyRashmi } from './components/sections/WhyRashmi'
import { YouTubeSection } from './components/sections/YouTubeSection'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { WhatsAppButton } from './components/layout/WhatsAppButton'
import { AuthCallbackPage } from './components/reviews/AuthCallbackPage'
import { ResetPasswordPage } from './components/reviews/ResetPasswordPage'
import { AuthProvider } from './contexts/AuthContext'
import './App.css'

export default function App() {
  if (window.location.pathname.replace(/\/+$/, '') === '/auth/callback') {
    return <AuthProvider><AuthCallbackPage /></AuthProvider>
  }
  if (window.location.pathname.replace(/\/+$/, '') === '/reset-password') {
    return <AuthProvider><ResetPasswordPage /></AuthProvider>
  }
  return <AuthProvider><LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content"><Hero /><Courses /><Audience /><WhyRashmi /><Testimonials /><YouTubeSection /><Contact /><FAQ /></main>
      <Footer /><WhatsAppButton />
    </MotionConfig>
  </LazyMotion></AuthProvider>
}
