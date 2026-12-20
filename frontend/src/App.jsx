import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import BookingModal from './components/BookingModal';
import AdminProfile from './components/AdminProfile';
import AdminBookings from './components/AdminBookings';
import CaseSheetEditor from './components/CaseSheetEditor';
import AdminClients from './components/AdminClients';
import MaintenancePage from './components/MaintenancePage';
import { Lock, LogOut, Calendar, User, FileText } from 'lucide-react';

export default function App() {
  const [view, setView] = useState('client'); // client | admin
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Maintenance mode detection (via ?maintenance=true query, env, or localStorage)
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(() => {
    try {
      const query = new URLSearchParams(window.location.search);
      if (query.get('maintenance') === 'true') return true;
      if (query.get('maintenance') === 'false') {
        localStorage.removeItem('shampsy_maintenance');
        return false;
      }
      return localStorage.getItem('shampsy_maintenance') === 'true';
    } catch {
      return false;
    }
  });

  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [showBookingModal, setShowBookingModal] = useState(() => {
    try {
      const query = new URLSearchParams(window.location.search);
      return query.get('book') === 'true' || query.get('action') === 'book' || window.location.hash === '#book';
    } catch {
      return false;
    }
  });
  const [prefillData, setPrefillData] = useState(() => {
    try {
      const query = new URLSearchParams(window.location.search);
      const mode = query.get('mode');
      const data = {
        client_name: query.get('name') || '',
        client_email: query.get('email') || '',
        client_phone: query.get('phone') || '',
        booking_date: query.get('date') || '',
        booking_time: query.get('time') || '',
        notes: query.get('notes') || '',
        consultation_mode: mode === 'online' || mode === 'offline' ? mode : undefined
      };
      return Object.values(data).some(Boolean) ? data : null;
    } catch {
      return null;
    }
  });
  const [activeAdminTab, setActiveAdminTab] = useState('bookings'); // bookings | profile | cases
  const [selectedBookingForCase, setSelectedBookingForCase] = useState(null);

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showAndroidInstructions, setShowAndroidInstructions] = useState(false);

  const [loadingQuote] = useState(() => {
    const quotes = [
      "Breathe in peace, breathe out worry.",
      "Quiet the mind and the soul will speak.",
      "Your mind will answer most questions if you learn to relax and wait.",
      "Almost everything will work again if you unplug it for a few minutes, including you.",
      "Give yourself grace. You are doing the best you can.",
      "You don't have to control your thoughts. You just have to stop letting them control you.",
      "Breathe. Let go. And remind yourself that this very moment is the only one you know you have for sure.",
      "Peace is a journey of a thousand miles and it must be taken one step at a time.",
      "Feelings are just visitors, let them come and go.",
      "You are stronger than you think, and calmer than you feel.",
      "Slow down. Calm your mind. Take a deep breath.",
      "Every day is a fresh start. Take a deep breath and start again."
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
  });

  const handleBookNextSession = (clientInfo) => {
    setPrefillData(clientInfo);
    setShowBookingModal(true);
  };

  const backendUrl = '';

  // Fetch initial profile and bookings
  const fetchProfile = () => {
    fetch(`${backendUrl}/api/profile`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          // Find Shamna or take the first therapist as primary profile
          const shamna = data.find(p => p.name.toLowerCase().includes('shamna')) || data[0];
          setProfile(shamna);
        } else {
          setProfile(data);
        }
      })
      .catch(err => console.error("Error fetching profile:", err));
  };

  const fetchBookings = () => {
    fetch(`${backendUrl}/api/bookings`)
      .then(res => res.json())
      .then(data => setBookings(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error fetching bookings:", err));
  };

  useEffect(() => {
    fetchProfile();
    fetchBookings();

    // Register PWA service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('Service Worker registered:', reg.scope))
        .catch(err => console.error('Service Worker registration failed:', err));
    }

    // Listen for PWA install prompt
    const handleInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    // Detect mobile devices (non-standalone browser)
    const detectMobileDevice = () => {
      const ua = navigator.userAgent;
      const isIphone = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
      const isAndroid = /Android/i.test(ua);
      const isMobile = isIphone || isAndroid || /webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
      
      if (isIphone) {
        setIsIOS(true);
      }
      
      if (isMobile && !isStandalone) {
        // Show banner after 3 seconds for mobile users to prompt installation
        setTimeout(() => setShowInstallBanner(true), 3000);
      }
    };
    detectMobileDevice();

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, []);

  const handleInstallClick = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted PWA installation');
        } else {
          console.log('User dismissed PWA installation');
        }
        setDeferredPrompt(null);
        setShowInstallBanner(false);
      });
    } else {
      setShowAndroidInstructions(true);
    }
  };

  const handleAdminPinSubmit = (e) => {
    e.preventDefault();
    if (adminPin === '1234') {
      setIsAdminAuthenticated(true);
      setPinError('');
      setAdminPin('');
    } else {
      setPinError('Invalid passcode. Please try again.');
      setAdminPin('');
    }
  };

  const handleStartCaseSheet = (booking) => {
    setSelectedBookingForCase(booking);
    setActiveAdminTab('cases');
  };

  const handleBackToBookings = () => {
    setSelectedBookingForCase(null);
    setActiveAdminTab('bookings');
  };

  const handleViewChange = (newView) => {
    setView(newView);
    // Reset selection if toggling
    if (newView === 'client') {
      setSelectedBookingForCase(null);
    }
  };

  // If site is in maintenance mode and user is not in admin login
  if (isMaintenanceMode && view !== 'admin') {
    return (
      <MaintenancePage 
        onRetry={() => {
          if (window.location.search.includes('maintenance')) {
            window.location.href = window.location.pathname;
          } else {
            window.location.reload();
          }
        }}
        onAdminLogin={() => {
          setView('admin');
        }}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar 
        currentView={view} 
        onViewChange={handleViewChange} 
        psychologistName={profile ? profile.name : ''}
        onBookClick={() => setShowBookingModal(true)}
        profile={profile}
      />

      {/* Main Content Area */}
      <main style={{ flex: 1 }}>
        {view === 'client' ? (
          /* Client View */
          profile ? (
            <Hero 
              profile={profile} 
              onBookClick={() => setShowBookingModal(true)} 
              onAdminClick={() => setView('admin')}
            />
          ) : (
            /* Premium Loading State */
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem', padding: '0 2rem' }}>
              <div className="spinner"></div>
              <div style={{ textAlign: 'center', maxWidth: '500px' }}>
                <p style={{ fontStyle: 'italic', fontSize: '1.1rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  "{loadingQuote}"
                </p>
              </div>
            </div>
          )
        ) : (
          /* Admin View (Requires passcode validation) */
          <div className="container admin-container fade-in">
            {!isAdminAuthenticated ? (
              /* PIN Access Screen */
              <div className="auth-container">
                <form onSubmit={handleAdminPinSubmit} className="auth-card">
                  <div style={{ display: 'inline-flex', alignSelf: 'center', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '50%' }}>
                    <Lock size={32} style={{ color: 'var(--accent)' }} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Portal Authentication</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                      Enter your clinical administration passcode.
                    </p>
                  </div>
                  
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <input 
                      type="password" 
                      className="form-control" 
                      placeholder="Passcode PIN" 
                      value={adminPin}
                      onChange={(e) => setAdminPin(e.target.value)}
                      maxLength={8}
                      style={{ textAlign: 'center', letterSpacing: '0.4em', fontSize: '1.2rem' }}
                      required 
                    />
                  </div>

                  {pinError && (
                    <span style={{ fontSize: '0.8rem', color: 'var(--error)', fontWeight: 500 }}>
                      {pinError}
                    </span>
                  )}

                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <button type="button" onClick={() => setView('client')} className="btn btn-secondary" style={{ flex: 1 }}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      Enter Portal
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Authenticated Admin Dashboard */
              <>
                <div className="admin-header">
                  <div>
                    <h2 style={{ fontSize: '1.8rem' }}>Clinical Administrator Dashboard</h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      Manage client appointments, profile updates, and digital case sheets.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button 
                      onClick={() => {
                        const next = !isMaintenanceMode;
                        setIsMaintenanceMode(next);
                        if (next) {
                          localStorage.setItem('shampsy_maintenance', 'true');
                        } else {
                          localStorage.removeItem('shampsy_maintenance');
                        }
                      }}
                      className={`btn btn-sm ${isMaintenanceMode ? 'btn-accent' : 'btn-secondary'}`}
                      style={{ fontSize: '0.82rem' }}
                      title="Toggle public under-maintenance screen"
                    >
                      {isMaintenanceMode ? '🚧 Maintenance: ON' : '🟢 Site: LIVE'}
                    </button>
                    <button 
                      onClick={() => setIsAdminAuthenticated(false)} 
                      className="btn btn-secondary btn-sm"
                      style={{ gap: '0.25rem' }}
                    >
                      <LogOut size={14} /> Lock Dashboard
                    </button>
                  </div>
                </div>

                {/* Dashboard Sub-Tabs Navigation */}
                <div className="admin-tabs">
                  <button 
                    onClick={() => {
                      setActiveAdminTab('bookings');
                      setSelectedBookingForCase(null);
                    }}
                    className={`tab-btn ${activeAdminTab === 'bookings' ? 'active' : ''}`}
                  >
                    <Calendar size={14} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline' }} />
                    Appointments ({bookings.filter(b => b.status !== 'cancelled').length})
                  </button>
                  <button 
                    onClick={() => {
                      setActiveAdminTab('clients');
                      setSelectedBookingForCase(null);
                    }}
                    className={`tab-btn ${activeAdminTab === 'clients' ? 'active' : ''}`}
                  >
                    <User size={14} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline' }} />
                    Client Records
                  </button>
                  <button 
                    onClick={() => setActiveAdminTab('cases')}
                    className={`tab-btn ${activeAdminTab === 'cases' ? 'active' : ''}`}
                  >
                    <FileText size={14} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline' }} />
                    Case Sheets (Google Docs Editor)
                  </button>
                  <button 
                    onClick={() => {
                      setActiveAdminTab('profile');
                      setSelectedBookingForCase(null);
                    }}
                    className={`tab-btn ${activeAdminTab === 'profile' ? 'active' : ''}`}
                  >
                    <User size={14} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline' }} />
                    Profile Details
                  </button>
                </div>

                {/* Tab Component Render */}
                {activeAdminTab === 'bookings' && (
                  <AdminBookings 
                    bookings={bookings} 
                    onRefresh={fetchBookings}
                    onStartCaseSheet={handleStartCaseSheet}
                    onBookNextSession={handleBookNextSession}
                  />
                )}

                {activeAdminTab === 'clients' && (
                  <AdminClients 
                    bookings={bookings} 
                    onStartCaseSheet={(booking) => {
                      setSelectedBookingForCase(booking);
                      setActiveAdminTab('cases');
                    }}
                    onOpenCaseSheet={(caseSheet) => {
                      setSelectedBookingForCase(caseSheet);
                      setActiveAdminTab('cases');
                    }}
                    onBookNextSession={handleBookNextSession}
                    onRefresh={fetchBookings}
                  />
                )}

                {activeAdminTab === 'cases' && (
                  <CaseSheetEditor 
                    initialCaseData={selectedBookingForCase}
                    onBackToBookings={handleBackToBookings}
                  />
                )}

                {activeAdminTab === 'profile' && (
                  <AdminProfile 
                    profile={profile} 
                    onProfileUpdate={(updatedProfile) => setProfile(updatedProfile)}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>

      <footer style={{ background: 'var(--text-primary)', color: 'var(--bg-secondary)', padding: '2.5rem 0 2rem', borderTop: '1px solid var(--border-color)', marginTop: '4rem' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div>
            <div className="logo" style={{ color: 'white' }}>
              <span>Shamna</span> <span style={{ color: 'white' }}>The Therapist</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#D4B895', marginTop: '0.35rem', fontWeight: 500 }}>
              Consultant Psychologist &amp; Therapist &middot; Manjeri, Malappuram, Kerala
            </p>
            <p style={{ fontSize: '0.8rem', color: '#8E7E74', marginTop: '0.25rem', maxWidth: '460px', lineHeight: '1.5' }}>
              Specialised in CBT, mind wellness, anxiety, depression, and relationship counselling. Offline clinic at <a href="https://hellomindclinics.com/" target="_blank" rel="noopener noreferrer" style={{ color: '#EBDCCE', textDecoration: 'underline' }}>HelloMind Clinic, Manjeri</a> (Offline Booking: <a href="tel:+916235901902" style={{ color: '#D4B895' }}>+91 6235 901 902</a>) &amp; online therapy worldwide at <strong style={{ color: '#EBDCCE' }}>www.shamnathetherapist.in</strong>.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
            {view === 'client' && (
              <button 
                onClick={() => handleViewChange('admin')} 
                style={{ background: 'transparent', border: 'none', color: '#8E7E74', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
              >
                Psychologist Portal Login
              </button>
            )}
            <div style={{ fontSize: '0.8rem', color: '#8E7E74' }}>
              &copy; {new Date().getFullYear()} Shamna Clinic &middot; Manjeri, Malappuram. All rights reserved.
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Chat Button */}
      {view === 'client' && profile && (() => {
        const rawWa = profile.contact_whatsapp || profile.contact_phone || '9567622844';
        const waDigits = rawWa.replace(/\D/g, '');
        const waHref = rawWa.startsWith('http')
          ? rawWa
          : `https://wa.me/${waDigits.length === 10 ? '91' + waDigits : waDigits}`;
        return (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            style={{
              position: 'fixed',
              bottom: '30px',
              right: '30px',
              backgroundColor: '#25D366',
              color: 'white',
              borderRadius: '50%',
              width: '60px',
              height: '60px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(37, 211, 102, 0.3)',
              zIndex: 999,
              transition: 'var(--transition)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.1)';
              e.currentTarget.style.backgroundColor = '#128C7E';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.backgroundColor = '#25D366';
            }}
            title="Chat on WhatsApp"
          >
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true">
              <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984a9.96 9.96 0 0 0 1.333 4.982L2 22l5.202-1.362a9.927 9.927 0 0 0 4.808 1.226h.003c5.502 0 9.99-4.479 9.991-9.986.002-2.67-1.037-5.18-2.93-7.071c-1.893-1.892-4.407-2.93-7.065-2.927zm0 18.211h-.002a8.293 8.293 0 0 1-4.225-1.162l-.303-.18-3.133.821.836-3.05-.197-.314a8.337 8.337 0 0 1-1.275-4.432c.002-4.596 3.743-8.335 8.342-8.335a8.318 8.318 0 0 1 5.9 2.445 8.297 8.297 0 0 1 2.443 5.894c-.003 4.598-3.744 8.337-8.346 8.337zm4.576-6.245c-.251-.126-1.484-.732-1.714-.816-.23-.084-.397-.126-.564.126-.167.251-.648.816-.794.983-.146.167-.293.188-.544.063-.251-.126-1.059-.39-2.017-1.245-.746-.665-1.249-1.486-1.395-1.737-.146-.251-.015-.387.11-.512.113-.112.251-.293.376-.439.126-.146.167-.251.251-.418.084-.167.042-.314-.021-.439-.063-.126-.564-1.359-.774-1.861-.204-.489-.411-.423-.564-.431h-.481c-.167 0-.439.063-.669.314-.23.251-.878.858-.878 2.092s.899 2.427 1.025 2.594c.126.167 1.77 2.703 4.289 3.79.599.259 1.067.413 1.431.529.601.191 1.148.164 1.581.099.482-.072 1.484-.607 1.693-1.193.209-.586.209-1.088.146-1.193-.063-.105-.23-.167-.481-.293z" />
            </svg>
          </a>
        );
      })()}
      {showBookingModal && (
        <BookingModal 
          prefillData={prefillData}
          onClose={() => {
            setShowBookingModal(false);
            setPrefillData(null);
            fetchBookings(); // Refresh bookings list
          }} 
        />
      )}

      {/* PWA Install Banner */}
      {showInstallBanner && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          left: '24px',
          right: '24px',
          maxWidth: '450px',
          margin: '0 auto',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          padding: '1.25rem',
          zIndex: 10000,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          animation: 'slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{ width: '40px', height: '40px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span style={{ fontFamily: 'Georgia, serif', fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--accent)' }}>S</span>
              </div>
              <div style={{ textAlign: 'left' }}>
                <strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)', display: 'block' }}>Install Shamna The Therapist</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-light)', margin: 0, lineHeight: '1.3' }}>
                  Add this app to your home screen for quick scheduling and session reminders.
                </p>
              </div>
            </div>
            <button 
              onClick={() => {
                setShowInstallBanner(false);
                setShowAndroidInstructions(false);
              }} 
              style={{ background: 'transparent', border: 'none', color: 'var(--text-light)', fontSize: '1.4rem', cursor: 'pointer', padding: '0 0.25rem', lineHeight: '1' }}
            >
              &times;
            </button>
          </div>
          
          {isIOS ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.35rem', textAlign: 'left' }}>
              <span>1. Tap the <strong>Share</strong> icon in Safari (bottom navigation bar).</span>
              <span>2. Scroll down and tap <strong>Add to Home Screen</strong>.</span>
            </div>
          ) : showAndroidInstructions ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.35rem', textAlign: 'left' }}>
              <span>1. Tap the browser's menu (three dots in top-right corner).</span>
              <span>2. Select <strong>Add to Home screen</strong> or <strong>Install app</strong>.</span>
              <button 
                onClick={() => setShowAndroidInstructions(false)} 
                className="btn btn-secondary btn-sm" 
                style={{ alignSelf: 'flex-end', marginTop: '0.25rem', padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
              >
                Back
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
              <button 
                onClick={() => setShowInstallBanner(false)} 
                className="btn btn-secondary btn-sm" 
                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem' }}
              >
                Not Now
              </button>
              <button 
                onClick={handleInstallClick} 
                className="btn btn-accent btn-sm" 
                style={{ flex: 2, padding: '0.5rem', fontSize: '0.85rem', color: '#ffffff' }}
              >
                Install App
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
