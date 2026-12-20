import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Users,
  Compass,
  ChevronDown
} from 'lucide-react';


function parseStat(value = '') {
  const clean = String(value).replace(/,/g, '').trim();
  const match = clean.match(/^(\d+(?:\.\d+)?)(.*)$/);
  return match ? { number: Number(match[1]), suffix: match[2] } : { number: 0, suffix: value };
}

function formatStat(number, suffix, decimal) {
  const current = decimal ? number.toFixed(1) : Math.round(number).toLocaleString('en-US');
  return `${current}${suffix}`;
}

function useCountUp(value, elementRef) {
  const parsed = parseStat(value);
  const hasDecimal = String(value).includes('.');
  const [display, setDisplay] = useState(() => formatStat(0, parsed.suffix, hasDecimal));
  const startedRef = useRef(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;
    startedRef.current = false;

    const { number: target, suffix: nextSuffix } = parseStat(value);
    const decimal = String(value).includes('.');
    const finish = () => setDisplay(formatStat(target, nextSuffix, decimal));

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return undefined;
    }

    let raf;

    const runAnimation = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const duration = 2000;
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        if (t >= 1) {
          finish();
          return;
        }
        setDisplay(formatStat(target * eased, nextSuffix, decimal));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    // Start on page load after a short delay
    const mountTimer = setTimeout(runAnimation, 500);

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        runAnimation();
        observer.unobserve(element);
      }
    }, { threshold: 0.1 });
    observer.observe(element);

    return () => {
      clearTimeout(mountTimer);
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [elementRef, value]);

  return display;
}

function CountStatCard({ value, label, onClick, title }) {
  const ref = useRef(null);
  const display = useCountUp(value, ref);

  return (
    <div
      ref={ref}
      className="editorial-stat-card scroll-reveal"
      onClick={onClick}
      role="button"
      tabIndex={0}
      title={title || `Click to view ${label}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <div className="stat-number">{display}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export default function Hero({ profile, onBookClick }) {
  const heroRef = useRef(null);
  const [faqExpanded, setFaqExpanded] = useState(false);

  // Scroll reveal animation observer (disappearing to appearing on scroll)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          } else {
            // allows elements to re-animate smoothly when scrolling back
            entry.target.classList.remove('in-view');
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
      }
    );

    const elements = document.querySelectorAll('.scroll-reveal, .scroll-reveal-scale');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [profile]);

  if (!profile) return null;

  // Clean WhatsApp number
  const rawPhone = profile.contact_whatsapp || profile.contact_phone || '';
  const cleanPhoneDigits = rawPhone.replace(/\D/g, '');
  const whatsappUrl = profile.contact_whatsapp && profile.contact_whatsapp.startsWith('http')
    ? profile.contact_whatsapp
    : `https://wa.me/${cleanPhoneDigits.length === 10 ? '91' + cleanPhoneDigits : cleanPhoneDigits}`;

  // LinkedIn url
  const linkedinUrl = profile.contact_linkedin || 'https://linkedin.com/in/shamna-therapist';

  // Stats fallback
  const totalConsultations = profile.total_consultations || '8,000+';
  const casesResolved = profile.cases_resolved || '8,000+';

  const defaultSpecialties = [
    'Behavioral Concerns',
    'Couple and Relationship Counselling',
    'Marital and Premarital Counselling',
    'Child Psychology',
    'Self-Esteem and Confidence Building',
    'Grief and Loss Counselling',
    'Academic Stress and Career Concerns',
    'Psychoeducation and Mental Wellness Promotion',
    'Cognitive Behavioral Therapy (CBT)',
    'Personal Growth and Resilience Building'
  ];

  const specialties = profile.specialties
    ? profile.specialties.split(',').map(s => s.trim()).filter(Boolean)
    : defaultSpecialties;

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="editorial-page-wrapper">
      {/* MAIN HERO SECTION */}
      <section ref={heroRef} className="editorial-hero">
        <div className="container editorial-hero-container">

          {/* LEFT COLUMN: Editorial Typography & Actions */}
          <div className="editorial-hero-left scroll-reveal">
            <h1 className="editorial-hero-title">
              {profile.name || 'Shamna'}
            </h1>

            {/* CTAs */}
            <div className="editorial-actions-row">
              <button
                onClick={onBookClick}
                className="editorial-btn-book-primary"
              >
                <Calendar size={18} />
                <span>Book a Consultation</span>
              </button>
            </div>

            {/* CONTACT ROW: Email | Call | WhatsApp | LinkedIn | Location */}
            <div className="editorial-contact-strip" aria-label="Contact channels">
              {profile.contact_email && (
                <>
                  <a
                    href={`mailto:${profile.contact_email}`}
                    className="editorial-contact-link"
                    title={`Email: ${profile.contact_email}`}
                  >
                    <Mail size={16} />
                    <span>Email</span>
                  </a>
                  <span className="editorial-contact-divider" aria-hidden="true">|</span>
                </>
              )}

              {profile.contact_phone && (
                <>
                  <a
                    href={`tel:${profile.contact_phone}`}
                    className="editorial-contact-link"
                    title={`Call: ${profile.contact_phone}`}
                  >
                    <Phone size={16} />
                    <span>Call</span>
                  </a>
                  <span className="editorial-contact-divider" aria-hidden="true">|</span>
                </>
              )}

              {/* WhatsApp */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-contact-link"
                title={`Chat on WhatsApp: ${profile.contact_whatsapp || profile.contact_phone || 'Available'}`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984a9.96 9.96 0 0 0 1.333 4.982L2 22l5.202-1.362a9.927 9.927 0 0 0 4.808 1.226h.003c5.502 0 9.99-4.479 9.991-9.986.002-2.67-1.037-5.18-2.93-7.071c-1.893-1.892-4.407-2.93-7.065-2.927zm3.176 13.916c-.288-.144-1.705-.84-1.968-.936c-.263-.096-.454-.144-.645.144c-.191.288-.741.936-.908 1.127c-.167.191-.334.215-.622.072a7.842 7.842 0 0 1-2.31-1.424a8.665 8.665 0 0 1-1.6-1.993c-.167-.288-.018-.444.126-.587c.129-.129.288-.335.431-.502c.144-.167.191-.288.288-.479c.096-.191.048-.36-.024-.503c-.072-.144-.645-1.554-.884-2.13c-.233-.564-.47-.487-.645-.496l-.551-.01c-.191 0-.502.072-.765.36c-.263.288-1.004.981-1.004 2.394s1.028 2.78 1.171 2.971c.144.191 2.022 3.088 4.9 4.331c.685.295 1.22.471 1.637.603c.688.219 1.314.188 1.808.115c.551-.082 1.705-.697 1.944-1.37c.24-.672.24-1.249.167-1.37c-.072-.121-.263-.193-.551-.337z" />
                </svg>
                <span>WhatsApp</span>
              </a>
              <span className="editorial-contact-divider" aria-hidden="true">|</span>

              {/* LinkedIn */}
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer me"
                className="editorial-contact-link"
                title="LinkedIn Profile"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.45c-.9 0-1.63.73-1.63 1.63s.73 1.63 1.63 1.63c.9 0 1.63-.73 1.63-1.63s-.73-1.63-1.63-1.63z" />
                </svg>
                <span>LinkedIn</span>
              </a>
              <span className="editorial-contact-divider" aria-hidden="true">|</span>

              {/* Instagram */}
              <a
                href="https://www.instagram.com/shamna_psy"
                target="_blank"
                rel="noopener noreferrer me"
                className="editorial-contact-link"
                title="Instagram: @shamna_psy"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                </svg>
                <span>Instagram</span>
              </a>
              <span className="editorial-contact-divider" aria-hidden="true">|</span>

              {/* Location */}
              <a
                href="https://www.google.com/maps/place/HelloMind+Psychological+Counselling+Centre/@11.1223783,76.1096491,19z/data=!4m6!3m5!1s0x3ba637f60af48ecb:0x898181d65bc19167!8m2!3d11.1225195!4d76.1100136!16s%2Fg%2F11zd3xr_qx!18m1!1e1?entry=ttu"
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-contact-link"
                title="Offline Clinic: HelloMind Psychological Counselling Centre, Thurakkal, Manjeri"
              >
                <MapPin size={16} />
                <span>Location</span>
              </a>
            </div>
          </div>

          {/* RIGHT COLUMN: Backdrop Aura, Rings & Cutout Portrait */}
          <div className="editorial-hero-right scroll-reveal-scale">
            <div className="editorial-visual-frame">
              {/* Concentric Golden/Warm Arc Rings */}
              <div className="editorial-halo-ring ring-outer" />
              <div className="editorial-halo-ring ring-inner" />

              {/* Soft warm circular backdrop disk */}
              <div className="editorial-halo-disk" />

              {/* Therapist Cutout Image (Transparent background) */}
              <img
                src="/therapist-hero-cutout.png"
                alt={`Portrait of ${profile.name || 'Shamna'}`}
                className="editorial-portrait-cutout"
              />
            </div>
          </div>

        </div>

        {/* BOTTOM WAVY SECTION WITH SCROLL-ANIMATED STATS */}
        <div className="editorial-wave-section">
          {/* Dual-tone curved wave svg divider */}
          <div className="editorial-wave-svg-container">
            <svg
              className="editorial-wave-svg"
              viewBox="0 0 1440 140"
              preserveAspectRatio="none"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Secondary softer wave in background for layered depth */}
              <path
                d="M0,45 C240,65 520,35 820,20 C1080,8 1260,35 1440,28 L1440,140 L0,140 Z"
                fill="rgba(72, 45, 28, 0.45)"
              />
              {/* Foreground rich chocolate wave */}
              <path
                d="M0,52 C280,72 580,42 860,24 C1100,10 1280,38 1440,32 L1440,140 L0,140 Z"
                fill="#3E2718"
              />
            </svg>
          </div>

          {/* Stats Bar */}
          <div className="editorial-stats-bar">
            <div className="container editorial-stats-flex">
              {/* Stat 1: Consultations */}
              <CountStatCard
                value={totalConsultations}
                label="CONSULTATIONS ATTENDED"
                onClick={onBookClick}
                title="Click to book a consultation"
              />

              <div className="editorial-stat-separator" aria-hidden="true" />

              {/* Stat 2: Care journeys */}
              <CountStatCard
                value={casesResolved}
                label="CARE JOURNEYS SUPPORTED"
                onClick={() => scrollTo('approach')}
                title="Click to explore my therapeutic approach"
              />


            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION (Anchor #about - Integrated, Unboxed, Name & Details only) */}
      <section className="editorial-about-section" id="about">
        <div className="container">
          <div className="editorial-about-container scroll-reveal">
            <p className="editorial-section-label">ABOUT YOUR THERAPIST</p>
            <h2 className="editorial-about-name">{profile.name}</h2>
            <p className="editorial-about-title">{profile.title || 'Psychologist'}</p>

            {profile.bio && (
              <p className="editorial-about-bio">{profile.bio}</p>
            )}


          </div>
        </div>
      </section>

      {/* SPECIALISATIONS TICKER SECTION (Anchor #specialisations - Moving Text with Hover Highlight) */}
      <section className="editorial-specialisations-section" id="specialisations">
        <div className="container">
          <div className="editorial-section-header scroll-reveal">
            <p className="editorial-section-label">AREAS OF EXPERTISE</p>
            <h2 className="editorial-section-heading">Specialisations</h2>
          </div>
        </div>

        <div className="marquee-outer-container scroll-reveal">
          <div className="marquee-track-container" aria-label="Moving list of clinical specialisations">
            {/* First track */}
            <div className="marquee-track">
              {[...specialties, ...specialties].map((spec, idx) => (
                <div
                  key={`track1-${idx}`}
                  className="marquee-item"
                  role="button"
                  tabIndex={0}
                  onClick={onBookClick}
                  title={`Specialisation: ${spec} - Click to book consultation`}
                >
                  <span className="marquee-item-text">{spec}</span>
                  <span className="marquee-item-bullet" aria-hidden="true">&#x2726;</span>
                </div>
              ))}
            </div>
            {/* Second clone track for flawless seamless loop */}
            <div className="marquee-track" aria-hidden="true">
              {[...specialties, ...specialties].map((spec, idx) => (
                <div
                  key={`track2-${idx}`}
                  className="marquee-item"
                  role="button"
                  tabIndex={0}
                  onClick={onBookClick}
                  title={`Specialisation: ${spec} - Click to book consultation`}
                >
                  <span className="marquee-item-text">{spec}</span>
                  <span className="marquee-item-bullet" aria-hidden="true">&#x2726;</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* APPROACH SECTION (Anchor #approach) */}
      <section className="editorial-approach-section" id="approach">
        <div className="container">
          <div className="editorial-section-header scroll-reveal">
            <p className="editorial-section-label">HOW WE CAN WORK TOGETHER</p>
            <h2 className="editorial-section-heading">Care that meets you where you are.</h2>
          </div>

          <div className="editorial-approach-grid">
            {[
              {
                num: '01',
                title: 'Make space',
                desc: 'A confidential first conversation gives you room to share what is on your mind without judgement.'
              },
              {
                num: '02',
                title: 'Find clarity',
                desc: 'Together, we gently identify recurring emotional patterns, inner strengths, and practical coping tools.'
              },
              {
                num: '03',
                title: 'Move forward',
                desc: 'Build a steadier, compassionate relationship with yourself, progressing at a pace that feels genuinely right.'
              }
            ].map((step, idx) => (
              <div
                key={step.num}
                className={`editorial-approach-card scroll-reveal stagger-delay-${idx + 1}`}
              >
                <span className="card-num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SERVICES SECTION (Anchor #services) */}
      <section className="editorial-services-section" id="services">
        <div className="container">
          <div className="editorial-section-header scroll-reveal">
            <p className="editorial-section-label">SERVICES & SPECIALISATIONS</p>
            <h2 className="editorial-section-heading">Thoughtful care tailored to your journey.</h2>
          </div>

          <div className="editorial-services-grid">
            {[
              {
                icon: <HeartHandshake size={24} />,
                title: 'Individual, Depression & Grief Counselling',
                desc: 'Private 50-minute one-on-one sessions in Malayalam or English for depression, low mood, grief, life transitions, and self-esteem.'
              },
              {
                icon: <Sparkles size={24} />,
                title: 'CBT for Anxiety, OCD & Overthinking',
                desc: 'Structured, evidence-based Cognitive Behavioural Therapy (CBT) to manage anxiety, panic attacks, OCD, and negative thought patterns.'
              },
              {
                icon: <Users size={24} />,
                title: 'Couple, Marital & Child Psychology',
                desc: 'Premarital and marital counselling, family communication support, and child & adolescent behavioral guidance.'
              },
              {
                icon: <Compass size={24} />,
                title: 'Stress, Burnout & Worldwide Online Therapy',
                desc: 'Mindfulness-based stress reduction and nervous system regulation—available offline in Manjeri or online worldwide.'
              }
            ].map((service, idx) => (
              <div
                key={idx}
                className={`service-card scroll-reveal stagger-delay-${idx + 1}`}
              >
                <div className="service-icon">{service.icon}</div>
                <h3>{service.title}</h3>
                <p>{service.desc}</p>
                <button onClick={onBookClick} className="service-book-btn">
                  Book this care <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RESOURCES & CONTACT PROMPT (Anchor #resources & #contact) */}
      <section className="editorial-contact-section" id="contact">
        <div className="container">
          <div className="contact-editorial-box scroll-reveal" id="resources">
            <div className="contact-editorial-copy">
              <p className="editorial-section-label">GET IN TOUCH</p>
              <h2>Take the first step at your own pace.</h2>
              <p>
                Whether you have questions about the therapeutic process or are ready to schedule your first consultation, reach out anytime.
              </p>

              <div className="contact-quick-links">
                {profile.contact_email && (
                  <a href={`mailto:${profile.contact_email}`} className="contact-quick-btn">
                    <Mail size={16} /> {profile.contact_email}
                  </a>
                )}
                {profile.contact_phone && (
                  <a href={`tel:${profile.contact_phone}`} className="contact-quick-btn">
                    <Phone size={16} /> {profile.contact_phone}
                  </a>
                )}
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="contact-quick-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984a9.96 9.96 0 0 0 1.333 4.982L2 22l5.202-1.362a9.927 9.927 0 0 0 4.808 1.226h.003c5.502 0 9.99-4.479 9.991-9.986.002-2.67-1.037-5.18-2.93-7.071c-1.893-1.892-4.407-2.93-7.065-2.927zm3.176 13.916c-.288-.144-1.705-.84-1.968-.936c-.263-.096-.454-.144-.645.144c-.191.288-.741.936-.908 1.127c-.167.191-.334.215-.622.072a7.842 7.842 0 0 1-2.31-1.424a8.665 8.665 0 0 1-1.6-1.993c-.167-.288-.018-.444.126-.587c.129-.129.288-.335.431-.502c.144-.167.191-.288.288-.479c.096-.191.048-.36-.024-.503c-.072-.144-.645-1.554-.884-2.13c-.233-.564-.47-.487-.645-.496l-.551-.01c-.191 0-.502.072-.765.36c-.263.288-1.004.981-1.004 2.394s1.028 2.78 1.171 2.971c.144.191 2.022 3.088 4.9 4.331c.685.295 1.22.471 1.637.603c.688.219 1.314.188 1.808.115c.551-.082 1.705-.697 1.944-1.37c.24-.672.24-1.249.167-1.37c-.072-.121-.263-.193-.551-.337z" /></svg>
                  <span>WhatsApp</span>
                </a>
                <a href={linkedinUrl} target="_blank" rel="noopener noreferrer me" className="contact-quick-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.45c-.9 0-1.63.73-1.63 1.63s.73 1.63 1.63 1.63c.9 0 1.63-.73 1.63-1.63s-.73-1.63-1.63-1.63z" /></svg>
                  <span>LinkedIn</span>
                </a>
                <a href="https://www.instagram.com/shamna_psy" target="_blank" rel="noopener noreferrer me" className="contact-quick-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" /></svg>
                  <span>Instagram</span>
                </a>
                <a href="https://jsdl.in/DT-99JGBGBYCX2" target="_blank" rel="noopener noreferrer me" className="contact-quick-btn">
                  <span>Justdial Profile</span>
                </a>
                <a href="https://www.google.com/maps/place/HelloMind+Psychological+Counselling+Centre/@11.1223783,76.1096491,19z/data=!4m6!3m5!1s0x3ba637f60af48ecb:0x898181d65bc19167!8m2!3d11.1225195!4d76.1100136!16s%2Fg%2F11zd3xr_qx!18m1!1e1?entry=ttu" target="_blank" rel="noopener noreferrer" className="contact-quick-btn">
                  <MapPin size={16} />
                  <span>Manjeri Clinic</span>
                </a>
              </div>

              {/* Offline Clinic Partner Card: HelloMind Manjeri */}
              <div className="clinic-partner-card">
                <div className="clinic-partner-header">
                  <a
                    href="https://hellomindclinics.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="HelloMind Psychological Counselling Clinic, Manjeri"
                    className="clinic-partner-logo-wrap"
                  >
                    <img src="/hellomind-logo.png" alt="HelloMind Clinic Manjeri Logo" className="clinic-partner-logo" />
                  </a>
                  <div className="clinic-partner-heading">
                    <div className="clinic-partner-eyebrow">
                      In-Person Clinic &middot; Manjeri (Serving Malappuram &amp; Kozhikode)
                    </div>
                    <a
                      href="https://hellomindclinics.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="clinic-partner-title"
                    >
                      HelloMind Psychological Counselling Clinic
                    </a>
                  </div>
                </div>

                <p className="clinic-partner-address">
                  First Floor, Falcon Plaza Building, Rajiv Gandhi Bypass Road, Near Malabar Hospital, Thurakkal, Manjeri &ndash; 676121
                </p>

                <div className="clinic-partner-actions">
                  <a href="tel:+916235901902" className="contact-quick-btn">
                    <Phone size={14} /> Offline Booking: +91 6235 901 902
                  </a>
                  <a href="https://wa.me/916235901902" target="_blank" rel="noopener noreferrer" className="contact-quick-btn">
                    WhatsApp Clinic
                  </a>
                  <span className="clinic-partner-hours">
                    Mon&ndash;Sat &middot; 9:00 AM &ndash; 5:00 PM
                  </span>
                </div>
              </div>
            </div>

            <div className="contact-editorial-action scroll-reveal-scale">
              <div className="consultation-card">
                <h3>Ready to begin?</h3>
                <p>Reserve an available online or in-person therapy session.</p>
                <button onClick={onBookClick} className="editorial-btn-book-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  <Calendar size={18} /> Book a Consultation
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LOCAL CARE & FAQ SECTION (Bottom expandable horizontal box — full text always in DOM for SEO) */}
      <section className="editorial-faq-section" id="faq">
        <div className="container">
          <div className={`faq-accordion-box scroll-reveal ${faqExpanded ? 'is-expanded' : ''}`}>
            <button
              type="button"
              className="faq-accordion-trigger"
              onClick={() => setFaqExpanded(prev => !prev)}
              aria-expanded={faqExpanded}
              aria-controls="faq-expandable-panel"
            >
              <div className="faq-accordion-title-group">
                <p className="editorial-section-label">PSYCHOLOGICAL CARE &amp; FAQ</p>
                <h2 className="faq-accordion-heading">
                  Shamna &mdash; Consultant Psychologist in Manjeri, Malappuram &amp; Online Worldwide
                </h2>
              </div>
              <span className="faq-accordion-toggle">
                <span>{faqExpanded ? 'Hide Details' : 'Read FAQ & Clinic Info'}</span>
                <ChevronDown size={18} className="faq-accordion-chevron" />
              </span>
            </button>

            <div id="faq-expandable-panel" className="faq-accordion-panel">
              <div className="faq-accordion-inner">
                <div className="editorial-faq-grid">
                  <div className="editorial-faq-card">
                    <h3>Why is Shamna considered one of the best psychologists in Manjeri &amp; Malappuram?</h3>
                    <p>
                      With 8,000+ consultations attended, Shamna is a trusted Consultant Psychologist &amp; Therapist sought by clients looking for the <strong>best psychologist in Manjeri and Malappuram</strong>, as well as from <strong>Kozhikode</strong> and worldwide. Specialising in Cognitive Behavioural Therapy (CBT), anxiety, OCD, depression, child guidance, and relationship counselling, she offers compassionate care in both <strong>Malayalam and English</strong>.
                    </p>
                  </div>

                  <div className="editorial-faq-card">
                    <h3>Where is the clinic located &amp; is the best online therapy available worldwide?</h3>
                    <p>
                      In-person (offline) psychological counselling is conducted exclusively at <strong>HelloMind Psychological Counselling Clinic, Manjeri</strong> (First Floor, Falcon Plaza Building, Rajiv Gandhi Bypass Road, Near Malabar Hospital, Thurakkal, Manjeri – 676121)—one of the best counselling clinics in Manjeri &amp; Malappuram, also accessible from Kozhikode. For offline booking, call or WhatsApp <a href="tel:+916235901902" style={{ color: 'var(--accent)', fontWeight: 600 }}>+91 6235 901 902</a>. Confidential <strong>online video consultations</strong> are available all over the world via <strong>www.shamnathetherapist.in</strong>.
                    </p>
                  </div>

                  <div className="editorial-faq-card">
                    <h3>Are counselling sessions available in Malayalam?</h3>
                    <p>
                      Yes. Therapy and psychological assessments are offered fluently in <strong>Malayalam and English</strong>, enabling clients across Kerala and the global Malayali diaspora to comfortably communicate and explore emotional healing in their native language.
                    </p>
                  </div>

                  <div className="editorial-faq-card">
                    <h3>Feeling mentally down, anxious, or overwhelmed?</h3>
                    <p>
                      You don&apos;t have to carry it alone. Speaking with a qualified psychologist in a safe, confidential space helps untangle heavy emotions, stress, low mood, and overthinking using evidence-based CBT and compassionate care.
                    </p>
                  </div>

                  <div className="editorial-faq-card">
                    <h3>How can I book an appointment with therapist Shamna?</h3>
                    <p>
                      Booking is instant. Click <strong>&quot;Book a Consultation&quot;</strong> on this website to choose an online video session (or message via <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontWeight: 600 }}>WhatsApp</a>) or an offline visit at HelloMind Clinic, Manjeri (<a href="tel:+916235901902" style={{ color: 'var(--accent)', fontWeight: 600 }}>+91 6235 901 902</a>).
                    </p>
                  </div>

                  <div className="editorial-faq-card">
                    <h3>Is a lady psychologist available for women&apos;s counselling &amp; global Malayalees?</h3>
                    <p>
                      Yes. As a female Consultant Psychologist, Shamna provides a warm, strictly confidential space for women—supporting postpartum emotional health, family and marital stress, career burnout, and anxiety in <strong>Malayalam and English</strong>, both offline in Manjeri and online for Malayalees worldwide.
                    </p>
                  </div>

                  <div className="editorial-faq-card" lang="ml">
                    <h3>മഞ്ചേരിയിലും മലപ്പുറത്തും ഓൺലൈൻ കൗൺസിലിംഗ് ലഭ്യമാണോ?</h3>
                    <p>
                      അതെ. കൺസൾട്ടന്റ് സൈക്കോളജിസ്റ്റ് ഷംനയുടെ നേരിട്ടുള്ള കൗൺസിലിംഗ് മഞ്ചേരി <strong>HelloMind ക്ലിനിക്കിൽ</strong> (+91 6235 901 902) ലഭ്യമാണ്. ലോകത്തെവിടെ നിന്നും മലയാളത്തിലും ഇംഗ്ലീഷിലും <strong>ഓൺലൈൻ വീഡിയോ കൗൺസിലിംഗ്</strong> www.shamnathetherapist.in വഴി ബുക്ക് ചെയ്യാം.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
