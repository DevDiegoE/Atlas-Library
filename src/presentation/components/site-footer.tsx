import { BookOpen, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'

const quickLinks = [
  { label: 'Browse Catalog', to: '/catalog' },
  { label: 'My Library', to: '/my-library' },
  { label: 'Reading Tracker', to: '/reading-tracker' },
  { label: 'New Arrivals', to: '/catalog?sort=year' },
]

const popularSubjects = [
  { label: 'Classic Fiction', to: '/catalog?q=classic%20fiction' },
  { label: 'Fantasy', to: '/catalog?subject=fantasy' },
  { label: 'Romance', to: '/catalog?q=romance' },
  { label: 'Dystopian', to: '/catalog?q=dystopian' },
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Link to="/" className="site-footer__brand-link">
              <span className="site-footer__brand-mark">
                <BookOpen size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Atlas Library</strong>
                <small>University Collection</small>
              </span>
            </Link>
            <p>
              Your gateway to knowledge. Explore, borrow, and discover your next great read at
              Atlas Library.
            </p>
          </div>

          <div>
            <h4>Quick Links</h4>
            <ul>
              {quickLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Popular Genres</h4>
            <ul>
              {popularSubjects.map((subject) => (
                <li key={subject.to}>
                  <Link to={subject.to}>{subject.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Contact Us</h4>
            <ul className="site-footer__contact-list">
              <li>
                <MapPin size={16} aria-hidden="true" />
                <span>123 University Ave, Academic City</span>
              </li>
              <li>
                <Phone size={16} aria-hidden="true" />
                <span>(555) 123-4567</span>
              </li>
              <li>
                <Mail size={16} aria-hidden="true" />
                <span>library@university.edu</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <p>&copy; {new Date().getFullYear()} Atlas Library. All rights reserved.</p>
          <div className="site-footer__policies">
            <Link to="/">Privacy Policy</Link>
            <Link to="/">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
