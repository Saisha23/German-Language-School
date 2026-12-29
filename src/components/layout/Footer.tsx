import { WHATSAPP } from '../../data/site'

const copyrightYear = new Date().getFullYear()

export function Footer() {
  return <footer className="footer"><div className="container">
    <div className="footer-top">
      <div className="footer-brand"><span className="brand-mark">DE</span><div><h3>German Language School</h3><p>Learn German. Expand Your Horizons.</p></div></div>
      <div className="footer-links"><b>Explore</b><a href="#courses">Courses & Classes</a><a href="#why">Why Learn With Rashmi</a><a href="#reviews">Reviews</a><a href="#youtube">YouTube Learning</a></div>
      <div className="footer-links"><b>Contact</b><a href="tel:+919811603711">+91 9811603711</a><span>Central Noida, India</span><a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a></div>
    </div>
    <div className="footer-bottom"><span>© {copyrightYear} German Language School</span><span>Online & Offline German Classes</span></div>
  </div></footer>
}
