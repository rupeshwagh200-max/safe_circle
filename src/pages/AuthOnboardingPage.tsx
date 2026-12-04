import React, { useState } from 'react';
import {
  ArrowRight,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  KeyRound,
  X,
} from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { HelplinesModal } from '../components/HelplinesModal';
import { useSafeCircle } from '../context/SafeCircleContext';
import { apiRequest } from '../lib/apiClient';
import { UserRole } from '../types/safecircle';

export const AuthOnboardingPage: React.FC = () => {
  const {
    navigate,
    talkerAccount,
    signInWithConsent,
    regenerateTalkerPseudonym,
    pushToast,
  } = useSafeCircle();

  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [identifier, setIdentifier] = useState(talkerAccount.contactIdentifier);
  const [otp, setOtp] = useState('482910');
  const [codeSent, setCodeSent] = useState(false);
  const [ageConsent, setAgeConsent] = useState(true);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [authStatus, setAuthStatus] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [helplinesOpen, setHelplinesOpen] = useState(false);

  // Account Recovery Modal (FR-AUTH-05)
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState(talkerAccount.contactIdentifier);
  const [recoverySent, setRecoverySent] = useState(false);

  // Staff MFA Modal (IAM / FR-ADM-01)
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffRole, setStaffRole] = useState<UserRole>('trust-safety-admin');
  const [staffMfaCode, setStaffMfaCode] = useState('739201');
  const [staffError, setStaffError] = useState('');

  const switchAuthMode = (mode: 'signin' | 'register') => {
    setAuthMode(mode);
    setAuthStatus(null);
    if (mode === 'register') {
      setIdentifier('');
      setOtp('');
      regenerateTalkerPseudonym();
    } else {
      setIdentifier(talkerAccount.contactIdentifier);
      setOtp('482910');
    }
  };

  const handleSendCode = () => {
    if (!identifier.trim()) {
      setAuthStatus({
        tone: 'error',
        text: 'Please enter a valid email address or mobile number to receive a one-time code.',
      });
      return;
    }
    setCodeSent(true);
    void (async () => {
      const res = await apiRequest<{ sent: boolean; message: string; previewCode?: string }>(
        '/api/v1/auth/otp/send',
        {
          method: 'POST',
          body: JSON.stringify({ identifier: identifier.trim() }),
        }
      );
      const code = res?.previewCode || '482910';
      setOtp(code);
      setAuthStatus({
        tone: 'success',
        text: res?.previewCode
          ? `Verification code sent to ${identifier}. Use ${code} for this pilot preview.`
          : `Verification code sent to ${identifier}. Use ${code} for this pilot preview.`,
      });
    })();
    window.setTimeout(() => setCodeSent(false), 3000);
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (failedAttempts >= 5) {
      setAuthStatus({
        tone: 'error',
        text: 'Too many invalid attempts. Authentication is temporarily rate-limited for account protection.',
      });
      return;
    }
    if (!identifier.trim()) {
      setAuthStatus({
        tone: 'error',
        text: 'Please enter your email address or phone number.',
      });
      return;
    }
    if (!ageConsent) {
      setAuthStatus({
        tone: 'error',
        text: 'You must confirm you are 18+ and accept the Terms, Privacy Notice, and peer-support boundaries to proceed.',
      });
      return;
    }
    if (otp.trim().length < 6) {
      setFailedAttempts((c) => c + 1);
      setAuthStatus({
        tone: 'error',
        text: 'Invalid verification code. Enter the 6-digit one-time code sent to your identifier.',
      });
      return;
    }
    signInWithConsent(identifier, 'talker', otp.trim());
    setFailedAttempts(0);
    setAuthStatus({
      tone: 'success',
      text:
        authMode === 'register'
          ? 'New account registered and consent v1.0 recorded. Choose Talker or Volunteer Listener on the right to continue.'
          : 'Verified and consent v1.0 recorded. Choose Talker or Volunteer Listener on the right to continue.',
    });
  };

  const handleRoleCard = (role: 'talker' | 'listener') => {
    if (!identifier.trim()) {
      setAuthStatus({
        tone: 'error',
        text: 'Please enter your email address or phone number on the left before selecting your role.',
      });
      return;
    }
    if (!ageConsent) {
      setAuthStatus({
        tone: 'error',
        text: 'Please confirm the 18+ age and boundary consent box on the left before selecting your role.',
      });
      return;
    }
    signInWithConsent(identifier, role === 'talker' ? 'talker' : 'listener-applicant', otp.trim() || '482910');
    if (role === 'talker') {
      navigate('talker-dashboard');
    } else {
      navigate('listener-training');
    }
  };

  const handleStaffSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (staffMfaCode.trim().length !== 6) {
      setStaffError('Enter a valid 6-digit MFA authenticator code for privileged staff access.');
      return;
    }
    signInWithConsent('staff@safecircle.org', staffRole, staffMfaCode.trim());
    setStaffModalOpen(false);
    setStaffError('');
    pushToast('success', 'Staff MFA verified. Privileged audit logging is active.');
    navigate(staffRole === 'trust-safety-admin' ? 'admin-safety' : 'admin-operations');
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) return;
    setRecoverySent(true);
    pushToast(
      'info',
      'If an eligible account matches that identifier, recovery instructions have been dispatched.'
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="auth" onOpenHelplines={() => setHelplinesOpen(true)} />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Sign-in & Age 18+ Consent */}
        <section className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div
              className="grid grid-cols-2 gap-1.5 p-1 bg-light-surface-container rounded-lg"
              role="tablist"
              aria-label="Account mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signin'}
                onClick={() => switchAuthMode('signin')}
                className={`py-2 px-3 rounded-md font-label text-label-md transition-colors ${
                  authMode === 'signin'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => switchAuthMode('register')}
                className={`py-2 px-3 rounded-md font-label text-label-md transition-colors ${
                  authMode === 'register'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                New registration
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-secondary">
                Step 1 · {authMode === 'register' ? 'Create private account & eligibility' : 'Eligibility & sign-in'}
              </span>
              <h1 className="font-headline text-headline-md text-light-primary">
                {authMode === 'register' ? 'Register for SafeCircle privately' : 'Enter SafeCircle privately'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {authMode === 'register'
                  ? 'Enter a new email or phone number to create an anonymous 18+ account. A unique pseudonym is assigned automatically.'
                  : 'Sign in with email or one-time verification. Your login identifier is never shared with Talkers or Listeners.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleVerify} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="authEmail" className="font-label text-label-md text-light-on-surface">
                Email or phone for verification
              </label>
              <input
                id="authEmail"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={authMode === 'register' ? 'you@example.com or +91...' : 'member@safecircle.org'}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-lg px-4 py-2.5 focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
              />
            </div>

            <div className="flex items-end gap-2.5">
              <div className="flex-1 flex flex-col gap-1.5">
                <label htmlFor="authOtp" className="font-label text-label-md text-light-on-surface">
                  One-time verification code
                </label>
                <input
                  id="authOtp"
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md px-4 py-2.5 focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={handleSendCode}
                className="px-5 py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
              >
                {codeSent ? 'Code sent' : 'Send code'}
              </button>
            </div>

            <label className="flex items-start gap-2.5 p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant cursor-pointer">
              <input
                type="checkbox"
                checked={ageConsent}
                onChange={(e) => setAgeConsent(e.target.checked)}
                className="mt-1 rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-md text-light-on-surface">
                I confirm I am <strong>18 years or older</strong> and accept the Terms, Privacy Notice, and peer-support boundaries (not therapy or emergency care).
              </span>
            </label>

            {authStatus && (
              <p
                role="alert"
                className={`font-label text-label-md ${
                  authStatus.tone === 'error' ? 'text-light-error' : 'text-light-secondary'
                }`}
              >
                {authStatus.text}
              </p>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg"
            >
              <span>{authMode === 'register' ? 'Register & continue' : 'Verify & continue'}</span>
            </button>

            <div className="flex items-center justify-between pt-2 text-body-md">
              <button
                type="button"
                onClick={() => {
                  setRecoverySent(false);
                  setRecoveryOpen(true);
                }}
                className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary hover:underline"
              >
                Trouble signing in? Recover account
              </button>
              <span className="font-mono text-mono-md text-light-on-surface-variant">
                Consent v1.0
              </span>
            </div>
          </form>
        </section>

        {/* Right: Role Onboarding */}
        <section className="lg:col-span-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-secondary">
              Step 2 · Choose your path
            </span>
            <h2 className="font-headline text-headline-md text-light-primary">
              How would you like to participate?
            </h2>
            <div className="flex flex-wrap items-center gap-2 font-body text-body-md text-light-on-surface-variant">
              <span>Your session pseudonym</span>
              <span className="font-mono text-mono-md text-light-primary bg-light-surface-container-low px-2 py-0.5 rounded-sm border border-light-outline-variant">
                {talkerAccount.pseudonym}
              </span>
              <span>is generated automatically.</span>
              <button
                type="button"
                onClick={regenerateTalkerPseudonym}
                className="inline-flex items-center gap-1 font-label text-label-md text-light-secondary hover:underline"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleRoleCard('talker')}
            className="text-left bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary rounded-lg p-6 flex flex-col gap-2.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <h3 className="font-title text-title-lg text-light-on-surface">
                Continue as Talker
              </h3>
              <ArrowRight className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Go to your Talker dashboard, complete a non-diagnostic mood reflection, and request a private peer conversation.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleRoleCard('listener')}
            className="text-left bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-secondary rounded-lg p-6 flex flex-col gap-2.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <h3 className="font-title text-title-lg text-light-on-surface">
                Apply as Volunteer Listener
              </h3>
              <HeartHandshake className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Review listener boundaries, complete training modules, pass the knowledge check, and submit for admin approval.
            </p>
          </button>

          <div className="pt-4 mt-2 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-light-on-surface-variant font-body text-body-md">
              <ShieldCheck className="w-4 h-4 text-light-primary" aria-hidden="true" />
              <span>Staff or Operations reviewer? (MFA required)</span>
            </div>
            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              className="font-label text-label-lg text-light-primary hover:underline whitespace-nowrap"
            >
              Open Admin Portal
            </button>
          </div>
        </section>
      </main>

      <HelplinesModal open={helplinesOpen} onClose={() => setHelplinesOpen(false)} />

      {/* Account Recovery Modal (FR-AUTH-05) */}
      {recoveryOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recoveryTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-md w-full p-6 flex flex-col gap-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="recoveryTitle" className="font-headline text-headline-sm text-light-primary">
                Account recovery
              </h2>
              <button
                type="button"
                onClick={() => setRecoveryOpen(false)}
                aria-label="Close recovery dialog"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Enter your verified contact identifier. For privacy, we never confirm whether a specific email or phone is registered.
            </p>
            <form onSubmit={handleRecoverySubmit} className="flex flex-col gap-4">
              <input
                type="text"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="Verified email or mobile number"
                className="w-full rounded-md border border-light-outline-variant px-4 py-2.5 font-body text-body-md"
              />
              {recoverySent && (
                <p className="font-label text-label-md text-light-secondary">
                  If an eligible account exists, a one-time recovery link has been sent.
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRecoveryOpen(false)}
                  className="px-4 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-light-primary"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Send recovery link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff MFA Modal */}
      {staffModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staffMfaTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-md w-full p-6 flex flex-col gap-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-light-primary" aria-hidden="true" />
                <h2 id="staffMfaTitle" className="font-headline text-headline-sm text-light-primary">
                  Staff MFA sign-in
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                aria-label="Close staff sign-in"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Privileged portals enforce least-privilege RBAC and record all evidence views and actions to the immutable audit trail.
            </p>
            <form onSubmit={handleStaffSignIn} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="staffRoleChoice" className="font-label text-label-md text-light-on-surface">
                  Staff role
                </label>
                <select
                  id="staffRoleChoice"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as UserRole)}
                  className="w-full rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
                >
                  <option value="trust-safety-admin">Trust &amp; Safety Admin (Safety cases)</option>
                  <option value="operations-admin">Operations Admin (Listener review &amp; config)</option>
                  <option value="listener-reviewer">Listener Reviewer (Applications only)</option>
                  <option value="analyst">Analyst (Aggregate metrics only)</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="staffMfaInput" className="font-label text-label-md text-light-on-surface">
                  6-digit authenticator code
                </label>
                <input
                  id="staffMfaInput"
                  type="text"
                  value={staffMfaCode}
                  onChange={(e) => setStaffMfaCode(e.target.value)}
                  maxLength={6}
                  className="w-full rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-md tabular-nums"
                />
              </div>
              {staffError && (
                <p role="alert" className="font-label text-label-md text-light-error">
                  {staffError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-light-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Verify MFA &amp; enter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
