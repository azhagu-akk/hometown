import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Menu, X } from 'lucide-react';
import { BackButton, BrandLogo, Tooltip } from '../common/UI.jsx';

const NAV_LINKS = [
  { to: '/discover', label: 'Communities' },
  { to: '/events', label: 'Events' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
];

export default function PublicLayout() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div onClick={scrollTop}>
            <BrandLogo showTagline />
          </div>

          <nav className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={scrollTop}
                  className={`text-sm font-medium transition-colors ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-fg-muted hover:text-emerald-700 dark:hover:text-emerald-400'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary !py-2 !px-4 !text-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary !py-2 !px-4 !text-sm">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary !py-2 !px-4 !text-sm">
                  Join Free
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <Tooltip content={mobileOpen ? 'Close menu' : 'Open menu'} position="left">
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="p-2 rounded-xl border border-border bg-surface cursor-pointer"
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </Tooltip>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => {
                  setMobileOpen(false);
                  scrollTop();
                }}
                className="block text-sm font-medium text-fg py-1.5"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 flex gap-2 border-t border-border">
              {isAuthenticated ? (
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="btn-primary flex-1">
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1">
                    Log in
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary flex-1">
                    Join Free
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 pb-20 sm:pb-8">
        {location.pathname !== '/' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
            <BackButton fallback="/" />
          </div>
        )}
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo />
            <p className="text-sm text-fg-muted max-w-sm">
              Stay Connected to Your Roots, Wherever You Are. A hyperlocal community platform uniting hometown residents with their global diaspora.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <h4 className="font-semibold text-fg mb-3">Platform</h4>
            <Link to="/discover" onClick={scrollTop} className="block text-fg-muted hover:text-emerald-700">Discover Communities</Link>
            <Link to="/events" onClick={scrollTop} className="block text-fg-muted hover:text-emerald-700">Upcoming Events</Link>
            <Link to="/how-it-works" onClick={scrollTop} className="block text-fg-muted hover:text-emerald-700">How It Works</Link>
            <Link to="/about" onClick={scrollTop} className="block text-fg-muted hover:text-emerald-700">About Us</Link>
          </div>
          <div className="space-y-2 text-sm">
            <h4 className="font-semibold text-fg mb-3">Legal</h4>
            <Link to="/privacy" onClick={scrollTop} className="block text-fg-muted hover:text-emerald-700">Privacy Policy</Link>
            <Link to="/terms" onClick={scrollTop} className="block text-fg-muted hover:text-emerald-700">Terms & Conditions</Link>
          </div>
        </div>
        <div className="border-t border-border py-4 text-center text-xs text-fg-muted">
          © {new Date().getFullYear()} Hometown Hub. Built to connect hometowns worldwide.
        </div>
      </footer>
    </div>
  );
}
