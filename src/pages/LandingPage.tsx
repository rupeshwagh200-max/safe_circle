import React, { useState } from 'react';
import {
  Lock,
  SlidersHorizontal,
  ShieldCheck,
  MessageSquare,
  Info,
  AlertTriangle,
  X,
  PhoneCall,
} from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { useSafeCircle } from '../context/SafeCircleContext';

export const LandingPage: React.FC = () => {
  const { navigate, helplines, talkerAccount } = useSafeCircle();
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [archModalOpen, setArchModalOpen] = useState(false);
  const [ageModalRole, setAgeModalRole] = useState<'talker' | 'listener' | null>(null);
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [ageError, setAgeError] = useState('');

  const activeHelplines = helplines.filter((h) => h.status === 'Active');

  const handleConfirmAge = () => {
    if (!ageConfirmed) {
      setAgeError('SafeCircle is strictly for adults aged 18+. Please confirm eligibility and peer-support boundaries to continue.');
      return;
    }
    const roleTarget = ageModalRole;
    setAgeModalRole(null);
    setAgeError('');
    if (roleTarget === 'listener') {
      navigate('listener-training');
    } else {
      navigate('mood-request');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="public" />

      <main id="top" className="flex-1">
        {/* Asymmetric Editorial Hero */}
        <section className="max-w-[1200px] mx-auto px-4 md:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <h1 className="font-headline text-display-lg text-light-primary text-balance">
                Sometimes you just need someone to listen.
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                SafeCircle connects adults aged 18+ with trained volunteer peer listeners in your preferred language. Conversations happen in private, text-only sessions using a pseudonym—never your legal name.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setAgeModalRole('talker')}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap"
                >
                  Request a listener
                </button>
                <button
                  type="button"
                  onClick={() => setAgeModalRole('listener')}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low transition-colors font-label text-label-lg whitespace-nowrap"
                >
                  Volunteer as listener
                </button>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Adults 18+ only · Free during pilot · Text-only private sessions
              </p>
            </div>

            {/* Session Preview Card */}
            <div className="lg:col-span-5">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                  <div className="flex items-center gap-2">
                    <Lock className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
                    <h2 className="font-title text-title-md text-light-on-surface">
                      Private peer session
                    </h2>
                  </div>
                  <span className="font-label text-label-md text-light-secondary">
                    Pseudonymous
                  </span>
                </header>

                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-body-md">
                    <span className="text-light-on-surface-variant">You appear as</span>
                    <span className="font-mono text-mono-md text-light-primary bg-light-surface-container-low px-2 py-0.5 rounded-sm">
                      {talkerAccount.pseudonym}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-body-md">
                    <span className="text-light-on-surface-variant">Matched listener</span>
                    <span className="font-mono text-mono-md text-light-secondary bg-light-secondary-container px-2 py-0.5 rounded-sm">
                      WarmHarbor-19
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-body-md">
                    <span className="text-light-on-surface-variant">Language &amp; topic</span>
                    <span className="font-label text-label-md text-light-on-surface">
                      English · Work &amp; burnout
                    </span>
                  </div>
                </div>

                <div className="bg-light-surface-container-low rounded-md p-4 flex flex-col gap-2.5">
                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 self-start max-w-[85%]">
                    <p className="font-body text-body-md text-light-on-surface">
                      Hi {talkerAccount.pseudonym}. I&apos;m here to listen at your pace. What&apos;s been weighing on you today?
                    </p>
                  </div>
                  <div className="bg-light-primary text-light-on-primary rounded-md p-3 self-end max-w-[85%]">
                    <p className="font-body text-body-md">
                      Thanks for being here. Work has felt overwhelming this week and I needed to talk.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Both participants can end or report a session at any time.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('private-chat')}
                    className="font-label text-label-md text-light-primary hover:underline whitespace-nowrap shrink-0"
                  >
                    Open session
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="bg-light-surface-container-low border-y border-light-outline-variant py-12"
        >
          <div className="max-w-[1200px] mx-auto px-4 md:px-8 flex flex-col gap-8">
            <div className="max-w-prose">
              <h2 className="font-headline text-headline-lg text-light-primary mb-2">
                How a session works
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                Every step is built around consent, language compatibility, and clear boundaries.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-3 h-full">
                <SlidersHorizontal className="w-6 h-6 text-light-primary" aria-hidden="true" />
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Choose language &amp; topic
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Complete a brief non-diagnostic mood reflection and pick the language and topic you want to discuss.
                </p>
              </article>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-3 h-full">
                <ShieldCheck className="w-6 h-6 text-light-secondary" aria-hidden="true" />
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Match with an approved listener
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Only volunteer listeners who pass boundary training, a knowledge check, and admin review can accept requests.
                </p>
              </article>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-3 h-full">
                <MessageSquare className="w-6 h-6 text-light-primary" aria-hidden="true" />
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Stay in control of the chat
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Chat privately in text. End the session, rate helpfulness, or report concerns anytime without exposing your legal name.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Safety Boundaries & Verified Helplines */}
        <section id="boundaries" className="max-w-[1200px] mx-auto px-4 md:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-lg text-light-primary text-balance">
                Clear peer-support boundaries
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
                SafeCircle is peer listening—not therapy, medical diagnosis, or an emergency service. Volunteer listeners are not clinicians and cannot prescribe, diagnose, or dispatch emergency help.
              </p>

              <div
                role="alert"
                className="flex items-start gap-4 p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface"
              >
                <Info className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-body text-body-md text-light-on-surface">
                  Pseudonymity protects your identity from other participants. Account credentials are kept strictly separate from chat transcripts and governed by our Privacy Notice.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setTermsModalOpen(true)}
                  className="font-label text-label-lg text-light-primary hover:underline"
                >
                  Read Terms &amp; Privacy Notice
                </button>
                <span className="text-light-outline-variant" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setArchModalOpen(true)}
                  className="font-label text-label-lg text-light-secondary hover:underline"
                >
                  View Security &amp; System Architecture
                </button>
              </div>
            </div>

            <div id="helplines" className="lg:col-span-6 flex flex-col gap-4">
              <div
                role="alert"
                className="flex items-start gap-4 p-4 rounded-md bg-light-error-container text-light-on-error-container"
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <p className="font-title text-title-md">Need urgent or clinical help?</p>
                  <p className="font-body text-body-md">
                    If you are in immediate danger or experiencing a crisis, contact local emergency services or a verified helpline below.
                  </p>
                </div>
              </div>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2">
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    Verified helplines (India pilot)
                  </h3>
                  <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    Reviewed {activeHelplines[0]?.lastReviewed || '03 Dec 2026'}
                  </span>
                </header>
                <div className="divide-y divide-light-outline-variant">
                  {activeHelplines.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">
                          {item.name}
                        </p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {item.source}
                        </p>
                      </div>
                      <a
                        href={`tel:${item.number}`}
                        className={`inline-flex items-center gap-1.5 font-mono text-mono-md tabular-nums shrink-0 hover:underline ${
                          item.isEmergency ? 'text-light-error' : 'text-light-primary'
                        }`}
                      >
                        <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.number}</span>
                      </a>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-light-surface-container-low border-t border-light-outline-variant">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <p className="font-body text-body-md text-light-on-surface-variant">
            SafeCircle · Peer emotional support for adults 18+
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('talker-dashboard')}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
            >
              Talker dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('listener-availability')}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
            >
              Listener portal
            </button>
            <button
              type="button"
              onClick={() => navigate('admin-safety')}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
            >
              Admin portal
            </button>
            <button
              type="button"
              onClick={() => setTermsModalOpen(true)}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
            >
              Terms &amp; privacy
            </button>
            <a
              href="#helplines"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
            >
              Helplines
            </a>
          </div>
        </div>
      </footer>

      {/* Age 18+ Eligibility & Role Confirmation Modal */}
      {ageModalRole && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ageModalTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-md w-full p-6 flex flex-col gap-4 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <h2 id="ageModalTitle" className="font-headline text-headline-sm text-light-primary">
                {ageModalRole === 'listener'
                  ? 'Apply as a volunteer Listener'
                  : 'Request a peer listener'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAgeModalRole(null);
                  setAgeError('');
                }}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {ageModalRole === 'listener'
                ? 'Confirm your eligibility to review volunteer listener boundaries, complete training modules, and take the knowledge check.'
                : 'Confirm your eligibility to continue privately with a non-diagnostic mood reflection and peer matching.'}
            </p>
            <label className="flex items-start gap-2.5 p-3 rounded-md bg-light-surface-container-low border border-light-outline-variant cursor-pointer">
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => {
                  setAgeConfirmed(e.target.checked);
                  if (e.target.checked) setAgeError('');
                }}
                className="mt-1 rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-md text-light-on-surface">
                I confirm that I am <strong>18 years or older</strong> and accept the Terms, Privacy Notice, and peer-support boundaries (not therapy or emergency care).
              </span>
            </label>
            {ageError && (
              <p role="alert" className="font-label text-label-md text-light-error">
                {ageError}
              </p>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAgeModalRole(null);
                  setAgeError('');
                }}
                className="px-5 py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAge}
                className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terms & Privacy Notice Modal */}
      {termsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="termsModalTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-2xl w-full p-6 flex flex-col gap-4 shadow-lg max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <h2 id="termsModalTitle" className="font-headline text-headline-sm text-light-primary">
                Terms, Privacy Notice &amp; Peer-Support Boundaries
              </h2>
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                aria-label="Close Terms and Privacy modal"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col gap-3 font-body text-body-md text-light-on-surface-variant">
              <p>
                <strong className="text-light-on-surface">1. Non-Clinical Peer Support:</strong> SafeCircle provides adult-only (18+) peer emotional listening. It does not offer therapy, clinical diagnosis, crisis intervention, medication guidance, or automated AI counselling.
              </p>
              <p>
                <strong className="text-light-on-surface">2. Pseudonymity &amp; Data Separation:</strong> Your login contact identifier is stored strictly in an isolated identity record and is never visible to Talkers or volunteer Listeners. Chat rooms display system-generated pseudonyms only.
              </p>
              <p>
                <strong className="text-light-on-surface">3. Restricted Safety Access &amp; Auditability:</strong> Private chat transcripts are encrypted in transit and at rest. Only authorized Trust &amp; Safety personnel may inspect permitted case evidence during an active safety investigation, with every access logged to an immutable audit trail.
              </p>
              <p>
                <strong className="text-light-on-surface">4. Retention, Export &amp; Deletion:</strong> You may request an export of your account data or initiate account deletion from your dashboard at any time. Where an active safety case requires lawful preservation, retention rules are communicated transparently.
              </p>
            </div>
            <div className="flex justify-end pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* System Architecture Modal */}
      {archModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="archModalTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-4xl w-full p-6 flex flex-col gap-4 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div>
                <h2 id="archModalTitle" className="font-headline text-headline-sm text-light-primary">
                  SafeCircle Production System Architecture
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Zero-trust edge protection, isolated services, pseudonymized storage, and immutable audit logging.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setArchModalOpen(false)}
                aria-label="Close architecture modal"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-md overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-03_at_12.40.55_PM_0febfd71.jpeg"
                alt="SafeCircle Production-Grade System Architecture diagram showing Public Edge, API Layer, Core Services, Data Stores, and Security & Observability"
                className="w-full h-auto object-contain"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setArchModalOpen(false)}
                className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
