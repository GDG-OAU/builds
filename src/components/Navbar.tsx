import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Cancel01Icon,
  Logout01Icon,
  Menu01Icon,
  Shield01Icon,
} from '@hugeicons/core-free-icons';
import { useApp } from '../context/AppContext';
import { UserAvatar } from './UserAvatar';
import { ConfirmModal } from './ConfirmModal';
import gdgMark from '../assets/gdg-mark.png';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Leaderboard', path: '/leaderboard' },
];

export const Navbar: React.FC = () => {
  const { user, isAdmin, signInWithGoogle, signOutUser } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const location = useLocation();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [mobileOpen]);

  return (
    <header ref={headerRef} className="sticky top-0 z-50 bg-white border-b-2 border-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-3">
          {/* Official GDG on Campus OAU Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 group min-w-0"
            title="Google Developer Group on Campus OAU"
          >
            <img
              src={gdgMark}
              alt="Google Developer Group logo"
              width={44}
              height={27}
              className="w-10 sm:w-11 h-auto shrink-0"
            />
            <div className="leading-tight truncate">
              <div className="text-sm sm:text-base font-bold text-ink tracking-tight truncate">
                Google Developer Group
              </div>
              <div className="text-[11px] sm:text-xs font-medium text-link truncate">
                on Campus OAU
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Main navigation">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-1.5 text-sm font-bold text-ink border-2 transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                    active
                      ? 'border-ink bg-pastel-yellow shadow-gdg-sm'
                      : 'border-transparent hover:border-ink hover:bg-pastel-yellow hover:shadow-gdg-sm'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {Boolean(user && isAdmin) && (
              <Link
                to="/admin"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-bold border-2 transition-all ${
                  location.pathname === '/admin'
                    ? 'border-ink bg-pastel-pink text-ink shadow-gdg-sm'
                    : 'border-transparent text-gdg-red hover:border-ink hover:bg-pastel-pink hover:text-ink hover:shadow-gdg-sm'
                }`}
              >
                <HugeiconsIcon icon={Shield01Icon} size={15} strokeWidth={2.25} />
                <span>Admin</span>
              </Link>
            )}
          </nav>

          {/* Desktop Action Buttons */}
          <div className="hidden md:flex items-center gap-2.5">
            <Link
              to="/submit"
              className="inline-flex items-center gap-1.5 bg-gdg-green hover:bg-gdg-green-hover text-white text-sm font-bold px-4 py-2 border-2 border-ink shadow-gdg-sm transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2.5} />
              <span>Submit Build</span>
            </Link>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l-2 border-ink/15">
                <UserAvatar user={user} size="sm" />
                <span
                  className="text-xs font-bold text-ink max-w-[120px] truncate"
                  title={user.displayName || user.email}
                >
                  {user.displayName || user.email.split('@')[0]}
                </span>
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="p-1.5 text-ink-muted hover:text-gdg-red border-2 border-transparent hover:border-ink hover:bg-pastel-pink transition-colors cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <HugeiconsIcon icon={Logout01Icon} size={17} strokeWidth={2.25} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 bg-white hover:bg-pastel-blue text-ink text-sm font-bold px-4 py-2 border-2 border-ink shadow-gdg-sm transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                  <path fill="#FBBC04" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z" />
                </svg>
                <span>Sign In</span>
              </button>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 bg-white border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            <HugeiconsIcon
              icon={mobileOpen ? Cancel01Icon : Menu01Icon}
              size={20}
              strokeWidth={2.25}
            />
          </button>
        </div>
      </div>

      {/* Mobile Accordion Drawer */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-200 ease-out bg-white ${
          mobileOpen ? 'max-h-[420px] border-t-2 border-ink opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-4 py-4 space-y-2">
          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-2.5 text-base font-bold text-ink border-2 transition-colors ${
                    active
                      ? 'bg-pastel-yellow border-ink'
                      : 'border-transparent hover:bg-surface hover:border-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {Boolean(user && isAdmin) && (
              <Link
                to="/admin"
                className="flex items-center gap-2 px-3 py-2.5 text-base font-bold text-gdg-red border-2 border-transparent hover:border-ink hover:bg-pastel-pink"
              >
                <HugeiconsIcon icon={Shield01Icon} size={18} strokeWidth={2.25} />
                <span>Admin Console</span>
              </Link>
            )}
          </nav>

          <div className="pt-2 space-y-2.5 border-t-2 border-ink/10">
            <Link
              to="/submit"
              className="w-full inline-flex items-center justify-center gap-2 bg-gdg-green text-white text-sm font-bold px-4 py-3 border-2 border-ink shadow-gdg-sm"
            >
              <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2.5} />
              <span>Submit Build</span>
            </Link>

            {user ? (
              <div className="flex items-center justify-between px-2 py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar user={user} size="sm" />
                  <span className="text-sm font-bold text-ink truncate max-w-[180px]">
                    {user.displayName || user.email.split('@')[0]}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="text-xs font-bold text-gdg-red underline cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-2 bg-white text-ink text-sm font-bold py-2.5 border-2 border-ink shadow-gdg-sm cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                  <path fill="#FBBC04" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z" />
                </svg>
                <span>Sign In with Google</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Sign Out"
        message="Are you sure you want to sign out of your account?"
        confirmLabel="Sign Out"
        cancelLabel="Stay Signed In"
        variant="danger"
        icon="logout"
        onConfirm={signOutUser}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </header>
  );
};
