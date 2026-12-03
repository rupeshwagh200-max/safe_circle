import React, { useState } from 'react';
import { ArrowRight, X, MessageSquare, Clock } from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { HelplinesModal } from '../components/HelplinesModal';
import { useSafeCircle } from '../context/SafeCircleContext';
import { ChatSession } from '../types/safecircle';

export const TalkerDashboardPage: React.FC = () => {
  const {
    navigate,
    talkerAccount,
    sessions,
    setActiveSessionId,
    setChatPerspective,
    pendingRequest,
    config,
    updateTalkerPreferences,
    createPrivacyRequest,
    privacyRequests,
    submitSafetyReport,
  } = useSafeCircle();

  const [selectedLangs, setSelectedLangs] = useState<string[]>(talkerAccount.preferredLanguages);
  const [matchAlerts, setMatchAlerts] = useState<boolean>(talkerAccount.matchAlertsEnabled);
  const [helplinesOpen, setHelplinesOpen] = useState(false);

  const [privacyModal, setPrivacyModal] = useState<{
    title: string;
    body: string;
  } | null>(null);

  const [reportTarget, setReportTarget] = useState<ChatSession | null>(null);
  const [reportCategory, setReportCategory] = useState('Boundary violation or clinical advice');
  const [reportDetails, setReportDetails] = useState('');

  const activeSession = sessions.find((s) => s.state === 'Active');
  const completedSessions = sessions.filter((s) => s.state === 'Ended');
  const enabledLanguages = config.supportedLanguages.filter((l) => l.enabled);

  const toggleLanguage = (code: string) => {
    setSelectedLangs((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSavePrefs = () => {
    updateTalkerPreferences(selectedLangs, matchAlerts);
  };

  const handlePrivacyAction = (type: 'Export' | 'Deletion') => {
    const req = createPrivacyRequest(type);
    setPrivacyModal({
      title: type === 'Export' ? 'Data export requested' : 'Account deletion requested',
      body: `Your request (#${req.id}) has been recorded with status "${req.status}". ${req.note}`,
    });
  };

  const handleSubmitPostReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    const res = submitSafetyReport({
      sessionId: reportTarget.id,
      reportedPseudonym: reportTarget.listenerPseudonym,
      category: reportCategory,
      details: reportDetails,
    });
    setReportTarget(null);
    setReportDetails('');
    setPrivacyModal({
      title: res.deduplicated ? 'Report linked to existing case' : 'Post-session report created',
      body: `A restricted Trust & Safety case (#${res.caseId}) has been logged for review without exposing your legal identity.`,
    });
  };

  const openSessionTranscript = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setChatPerspective('talker');
    navigate('private-chat');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="talker" onOpenHelplines={() => setHelplinesOpen(true)} />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-8">
        {/* Top Welcome & Primary CTA */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1.5 max-w-prose">
            <h1 className="font-headline text-headline-lg text-light-primary">
              Welcome back, {talkerAccount.pseudonym}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Your preferences and session history stay private to your account. Start a new peer-listening request whenever you need to talk.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('mood-request')}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap"
          >
            <span>Request a listener</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        {/* Active Session or Pending Request Resume Strip */}
        {(activeSession || pendingRequest) && (
          <section className="bg-light-secondary-container/60 border border-light-secondary/30 rounded-lg px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {pendingRequest ? (
                <Clock className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
              ) : (
                <MessageSquare className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="font-title text-title-md text-light-on-secondary-container">
                  {pendingRequest
                    ? `Pending listener request #${pendingRequest.id} · ${pendingRequest.language} · ${pendingRequest.topic}`
                    : `Active peer session with ${activeSession?.listenerPseudonym} · ${activeSession?.language} · ${activeSession?.topic}`}
                </p>
                <p className="font-body text-body-md text-light-on-secondary-container/80">
                  {pendingRequest
                    ? 'Waiting for an approved volunteer listener to accept.'
                    : 'Private text-only session is open and ready to continue.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                pendingRequest
                  ? navigate('mood-request')
                  : activeSession && openSessionTranscript(activeSession.id)
              }
              className="px-5 py-2 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {pendingRequest ? 'View waiting room' : 'Resume chat'}
            </button>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Recent Sessions */}
          <section className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <h2 className="font-headline text-headline-md text-light-primary">Recent sessions</h2>
              <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                {completedSessions.length} completed
              </span>
            </header>

            {completedSessions.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center gap-3">
                <p className="font-title text-title-md text-light-on-surface">
                  No completed sessions yet
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                  When you complete a private peer conversation, your session summary and post-session safety options will appear here.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('mood-request')}
                  className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Start your first request
                </button>
              </div>
            ) : (
              <div className="divide-y divide-light-outline-variant">
                {completedSessions.map((session) => (
                  <div
                    key={session.id}
                    className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-mono-md text-light-secondary bg-light-secondary-container px-2 py-0.5 rounded-sm">
                          {session.listenerPseudonym}
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          {session.language} · {session.topic}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                        {session.dateLabel} · {session.durationMinutes} min ·{' '}
                        {session.feedback
                          ? session.feedback.helpful
                            ? 'Rated helpful'
                            : 'Rated not helpful'
                          : 'Feedback skipped'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openSessionTranscript(session.id)}
                        className="px-4 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container-low whitespace-nowrap"
                      >
                        View transcript
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportTarget(session)}
                        className="px-4 py-2 rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 font-label text-label-md whitespace-nowrap"
                      >
                        Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right: Preferences & Privacy Controls (FR-USER-01, FR-USER-03, FR-USER-04) */}
          <aside className="lg:col-span-4 flex flex-col gap-4">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Saved preferences
                </h2>
                <button
                  type="button"
                  onClick={handleSavePrefs}
                  className="font-label text-label-md text-light-secondary hover:underline"
                >
                  Save
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Preferred languages
                </span>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Preferred languages">
                  {enabledLanguages.map((lang) => {
                    const active = selectedLangs.includes(lang.code);
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleLanguage(lang.code)}
                        className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
                          active
                            ? 'bg-light-secondary-container text-light-on-secondary-container border border-light-secondary'
                            : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                        }`}
                      >
                        {lang.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-3">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="font-body text-body-md text-light-on-surface">
                    Match availability alerts
                  </span>
                  <input
                    type="checkbox"
                    checked={matchAlerts}
                    onChange={(e) => setMatchAlerts(e.target.checked)}
                    className="rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
                  />
                </label>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    Essential security &amp; safety notices
                  </span>
                  <span className="font-label text-label-md text-light-secondary">Always on</span>
                </div>
              </div>
            </article>

            <article className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-6 flex flex-col gap-3">
              <h2 className="font-title text-title-md text-light-on-surface">
                Privacy &amp; account data
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Request a copy of your account data or initiate account deletion under our retention policy.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handlePrivacyAction('Export')}
                  className="px-4 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container whitespace-nowrap"
                >
                  Request export
                </button>
                <button
                  type="button"
                  onClick={() => handlePrivacyAction('Deletion')}
                  className="px-4 py-2 rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 font-label text-label-md whitespace-nowrap"
                >
                  Delete account
                </button>
              </div>

              {privacyRequests.length > 0 && (
                <div className="pt-3 mt-1 border-t border-light-outline-variant flex flex-col gap-2">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Recent requests
                  </span>
                  {privacyRequests.slice(0, 2).map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between text-body-md gap-2"
                    >
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">
                        #{req.id} ({req.type})
                      </span>
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </aside>
        </div>
      </main>

      <HelplinesModal open={helplinesOpen} onClose={() => setHelplinesOpen(false)} />

      {/* Post-session Report Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashReportTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-md w-full p-6 flex flex-col gap-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="dashReportTitle" className="font-headline text-headline-sm text-light-primary">
                Report session #{reportTarget.id}
              </h2>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                aria-label="Close report dialog"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Report concerns regarding{' '}
              <span className="font-mono text-mono-md text-light-on-surface">
                {reportTarget.listenerPseudonym}
              </span>
              . Your legal identity is never disclosed.
            </p>
            <form onSubmit={handleSubmitPostReport} className="flex flex-col gap-4">
              <select
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md py-2 px-3"
              >
                <option>Boundary violation or clinical advice</option>
                <option>Harassment or disrespectful language</option>
                <option>Requesting personal contact details</option>
                <option>Urgent safety concern</option>
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Optional details for the Trust & Safety reviewer..."
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md p-3"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="px-4 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-light-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-light-error text-light-on-error font-label text-label-md"
                >
                  Submit report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Privacy / Confirmation Modal */}
      {privacyModal && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacyModalTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-md w-full p-6 flex flex-col gap-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="privacyModalTitle" className="font-headline text-headline-sm text-light-primary">
                {privacyModal.title}
              </h2>
              <button
                type="button"
                onClick={() => setPrivacyModal(null)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {privacyModal.body}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPrivacyModal(null)}
                className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
