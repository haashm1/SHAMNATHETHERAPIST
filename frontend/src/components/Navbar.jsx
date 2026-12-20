import { useState, useEffect } from 'react';
import { Calendar, LayoutDashboard, Menu, X } from 'lucide-react';

export default function Navbar({ currentView, onViewChange, psychologistName, onBookClick }) {
  const [activeLink, setActiveLink] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showMobileBook, setShowMobileBook] = useState(false);

  // Show sticky book button on mobile & update active nav underline on scroll
  useEffect(() => {
    const sections = [
      { id: 'about', key: 'about' },
      { id: 'specialisations', key: 'specialisations' },
      { id: 'approach', key: 'approach' },
      { id: 'services', key: 'services' },
      { id: 'contact', key: 'contact' },
      { id: 'faq', key: 'faq' }
    ];

    const handleScroll = () => {
      if (window.innerWidth <= 768) {
        setShowMobileBook(window.scrollY > 200);
      } else {
        setShowMobileBook(false);
      }

      if (currentView !== 'client') return;

      const scrollY = window.scrollY;
      if (scrollY < 160) {
        setActiveLink('home');
        return;
      }

      // If near the bottom of the page, highlight the last visible section
      if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 60) {
        setActiveLink('faq');
        return;
      }

      const triggerOffset = 140;
      let currentKey = 'home';
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= triggerOffset) {
            currentKey = sec.key;
          }
        }
      }
      setActiveLink(currentKey);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [currentView]);

  const navLinks = [
    { id: 'top',              key: 'home',             label: 'Home' },
    { id: 'about',            key: 'about',            label: 'About' },
    { id: 'specialisations',  key: 'specialisations',  label: 'Specialisations' },
    { id: 'approach',         key: 'approach',         label: 'Approach' },
    { id: 'services',         key: 'services',         label: 'Services' },
    { id: 'faq',              key: 'faq',              label: 'FAQ' },
    { id: 'contact',          key: 'contact',          label: 'Contact' },
  ];

  const scrollToSection = (id, linkName) => {
    setMenuOpen(false);
    setActiveLink(linkName);
    if (currentView !== 'client') {
      onViewChange('client');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
      return;
    }
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="navbar-editorial">
      <div className="container nav-editorial-container">
        {/* Brand Logo matching screenshot */}
        <div 
          className="editorial-logo" 
          onClick={() => scrollToSection('top', 'home')}
          role="button"
          tabIndex={0}
        >
          <span className="logo-shamna">Shamna</span>
          <span className="logo-tagline"> the Therapist</span>
        </div>

        {/* Desktop Center Navigation */}
        {currentView === 'client' && (
          <nav className="editorial-nav-links" aria-label="Main Navigation">
            {navLinks.map(({ id, key, label }) => (
              <button
                key={key}
                onClick={() => scrollToSection(id, key)}
                className={`nav-item-btn ${activeLink === key ? 'is-active' : ''}`}
              >
                {label}
              </button>
            ))}
          </nav>
        )}

        {/* Right: Book + Hamburger */}
        <div className="nav-editorial-actions">
          {currentView === 'client' ? (
            <>
              <button onClick={onBookClick} className="editorial-btn-book nav-book-desktop">
                <Calendar size={16} />
                <span>Book a Consultation</span>
              </button>
              <button
                className="nav-hamburger"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </>
          ) : (
            <div className="admin-status-pill">
              <span>Logged in as <strong>{psychologistName || 'Psychologist'}</strong></span>
              <button
                onClick={() => onViewChange('client')}
                className="btn btn-secondary btn-sm"
              >
                <LayoutDashboard size={15} /> View Client Site
              </button>
            </div>
          )}
        </div>
      </div>
      {/* Mobile Drawer */}
      {currentView === 'client' && menuOpen && (
        <div className="nav-mobile-drawer" aria-label="Mobile Navigation">
          {navLinks.map(({ id, key, label }) => (
            <button
              key={key}
              onClick={() => scrollToSection(id, key)}
              className={`nav-mobile-link ${activeLink === key ? 'is-active' : ''}`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => { setMenuOpen(false); onBookClick(); }}
            className="nav-mobile-book-btn"
          >
            <Calendar size={16} /> Book a Consultation
          </button>
        </div>
      )}

      {/* Sticky mobile book bar — appears after scrolling past hero */}
      {currentView === 'client' && (
        <div className={`mobile-sticky-book-bar ${showMobileBook ? 'mobile-sticky-book-bar--visible' : ''}`}>
          <button onClick={onBookClick} className="mobile-sticky-book-btn">
            <Calendar size={16} />
            <span>Book a Consultation</span>
          </button>
        </div>
      )}
    </header>
  );
}
