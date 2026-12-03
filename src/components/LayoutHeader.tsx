import React, { useState } from 'react';
import {
  Shield,
  Menu,
  X,
  ArrowLeft,
  BadgeCheck,
  ShieldAlert,
  LogOut,
} from 'lucide-react';
import { useSafeCircle } from '../context/SafeCircleContext';
import { RouteKey, UserRole } from '../types/safecircle';

interface LayoutHeaderProps {
  variant: 'public' | 'auth' | 'talker' | 'request' | 'listener' | 'admin';
  onOpenHelplines?: () => void;
}

export const LayoutHeader: React.FC<LayoutHeaderProps> = ({ variant, onOpenHelplines }) => {
  const {
    route,
    navigate,
    talkerAccount,
    signOut,
    currentRole,
    setCurrentRole,
  } = useSafeCircle();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (target: RouteKey) => {
    setMobileOpen(false);
    navigate(target);
  };

  if (variant === 'admin') {
    const adminRoles: { value: UserRole; label: string }[] = [
      { value: 'trust-safety-admin', label: 'Trust & Safety Admin' },
      { value: 'operations-admin', label: 'Operations Admin' },
      { value: 'listener-reviewer', label: 'Listener Reviewer' },
      { value: 'analyst', label: 'Analyst (Aggregate only)' },
    ];
    const effectiveAdminRole = adminRoles.some((r) => r.value === currentRole)
      ? currentRole
      : route === 'admin-safety'
      ? 'trust-safety-admin'
      : 'operations-admin';

    return (
      <header className="bg-light-primary text-light-on-primary sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white rounded-sm"
          >
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            <span className="font-title text-title-lg">SafeCircle Admin</span>
          </button>

          <nav aria-label="Admin navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNav('admin-safety')}
              className={`font-label text-label-lg whitespace-nowrap shrink-0 pb-1 transition-colors ${
                route === 'admin-safety'
                  ? 'text-light-on-primary border-b-2 border-light-on-primary'
                  : 'text-light-on-primary-container hover:text-light-on-primary'
              }`}
            >
              Safety cases
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin-operations')}
              className={`font-label text-label-lg whitespace-nowrap shrink-0 pb-1 transition-colors ${
                route === 'admin-operations'
                  ? 'text-light-on-primary border-b-2 border-light-on-primary'
                  : 'text-light-on-primary-container hover:text-light-on-primary'
              }`}
            >
              Listener review &amp; ops
            </button>
            <button
              type="button"
              onClick={() => handleNav('talker-dashboard')}
              className="font-label text-label-lg whitespace-nowrap shrink-0 pb-1 text-light-on-primary-container hover:text-light-on-primary transition-colors"
            >
              Talker view
            </button>
            <button
              type="button"
              onClick={() => handleNav('listener-availability')}
              className="font-label text-label-lg whitespace-nowrap shrink-0 pb-1 text-light-on-primary-container hover:text-light-on-primary transition-colors"
            >
              Listener view
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <label htmlFor="adminRoleSelect" className="sr-only">
              Active staff role
            </label>
            <select
              id="adminRoleSelect"
              value={effectiveAdminRole}
              onChange={(e) => setCurrentRole(e.target.value as UserRole)}
              className="hidden sm:block rounded-md bg-light-primary-container text-light-on-primary border border-light-on-primary-container/40 font-label text-label-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/60"
            >
              {adminRoles.map((r) => (
                <option key={r.value} value={r.value} className="text-light-on-surface bg-white">
                  Role: {r.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={signOut}
              className="px-4 py-2 rounded-full bg-light-primary-container text-light-on-primary border border-light-on-primary-container font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  if (variant === 'auth') {
    return (
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="flex items-center gap-2 text-light-primary whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-title text-title-lg text-light-primary">SafeCircle</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onOpenHelplines) {
                onOpenHelplines();
              } else {
                handleNav('landing');
              }
            }}
            className="font-label text-label-md text-light-error hover:underline whitespace-nowrap shrink-0"
          >
            Verified helplines
          </button>
        </div>
      </header>
    );
  }

  if (variant === 'request') {
    return (
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => handleNav('talker-dashboard')}
              className="inline-flex items-center gap-1.5 text-light-on-surface-variant hover:text-light-primary font-label text-label-lg whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>
            <span className="text-light-outline-variant" aria-hidden="true">
              |
            </span>
            <span className="font-title text-title-md text-light-primary truncate">
              Request a peer listener
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-light-on-surface font-mono text-mono-md">
              <BadgeCheck className="w-4 h-4 text-light-secondary" aria-hidden="true" />
              <span>{talkerAccount.pseudonym}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                if (onOpenHelplines) {
                  onOpenHelplines();
                } else {
                  handleNav('landing');
                }
              }}
              className="font-label text-label-md text-light-error hover:underline whitespace-nowrap shrink-0"
            >
              Verified helplines
            </button>
          </div>
        </div>
      </header>
    );
  }

  if (variant === 'talker') {
    return (
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="flex items-center gap-2 text-light-primary whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-title text-title-lg text-light-primary">SafeCircle</span>
          </button>

          <nav aria-label="Talker navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNav('talker-dashboard')}
              className={`font-label text-label-lg whitespace-nowrap shrink-0 pb-1 ${
                route === 'talker-dashboard'
                  ? 'text-light-primary border-b-2 border-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNav('mood-request')}
              className="font-label text-label-lg whitespace-nowrap shrink-0 text-light-on-surface-variant hover:text-light-primary pb-1"
            >
              Request listener
            </button>
            <button
              type="button"
              onClick={() => handleNav('private-chat')}
              className="font-label text-label-lg whitespace-nowrap shrink-0 text-light-on-surface-variant hover:text-light-primary pb-1"
            >
              Active chat
            </button>
            <button
              type="button"
              onClick={() => (onOpenHelplines ? onOpenHelplines() : handleNav('landing'))}
              className="font-label text-label-lg whitespace-nowrap shrink-0 text-light-on-surface-variant hover:text-light-primary pb-1"
            >
              Helplines
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline font-mono text-mono-md text-light-on-surface">
              {talkerAccount.pseudonym}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
    );
  }

  if (variant === 'listener') {
    return (
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="flex items-center gap-2 text-light-primary whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-title text-title-lg text-light-primary">SafeCircle</span>
          </button>

          <nav aria-label="Listener navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNav('listener-training')}
              className={`font-label text-label-lg whitespace-nowrap shrink-0 pb-1 ${
                route === 'listener-training'
                  ? 'text-light-primary border-b-2 border-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              Training &amp; quiz
            </button>
            <button
              type="button"
              onClick={() => handleNav('listener-availability')}
              className={`font-label text-label-lg whitespace-nowrap shrink-0 pb-1 ${
                route === 'listener-availability'
                  ? 'text-light-primary border-b-2 border-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              Availability &amp; requests
            </button>
            <button
              type="button"
              onClick={() => handleNav('private-chat')}
              className="font-label text-label-lg whitespace-nowrap shrink-0 text-light-on-surface-variant hover:text-light-primary pb-1"
            >
              Active chat
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline font-mono text-mono-md text-light-secondary">
              {route === 'listener-training' ? 'Applicant · WarmHarbor-19' : 'Approved · WarmHarbor-19'}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Public landing top bar
  return (
    <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNav('landing');
          }}
          className="flex items-center gap-2 text-light-primary whitespace-nowrap shrink-0"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-title text-title-lg text-light-primary">SafeCircle</span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          <a
            href="#how-it-works"
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            How it works
          </a>
          <a
            href="#boundaries"
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            Safety &amp; boundaries
          </a>
          <a
            href="#helplines"
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            Helplines
          </a>
          <button
            type="button"
            onClick={() => handleNav('auth')}
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            Sign in
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('mood-request')}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap shrink-0"
          >
            Request a listener
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant text-light-primary"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-4 py-4 flex flex-col gap-3">
          <a
            href="#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="font-label text-label-lg text-light-on-surface py-1"
          >
            How it works
          </a>
          <a
            href="#boundaries"
            onClick={() => setMobileOpen(false)}
            className="font-label text-label-lg text-light-on-surface py-1"
          >
            Safety &amp; boundaries
          </a>
          <a
            href="#helplines"
            onClick={() => setMobileOpen(false)}
            className="font-label text-label-lg text-light-on-surface py-1"
          >
            Helplines
          </a>
          <button
            type="button"
            onClick={() => handleNav('auth')}
            className="text-left font-label text-label-lg text-light-primary py-1"
          >
            Sign in / Role onboarding
          </button>
        </div>
      )}
    </header>
  );
};
