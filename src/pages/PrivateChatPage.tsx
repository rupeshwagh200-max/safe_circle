import React, { useState, useRef, useEffect } from 'react';
import {
  Shield,
  Flag,
  Send,
  Info,
  AlertTriangle,
  X,
  Wifi,
  WifiOff,
  RotateCcw,
  PhoneCall,
} from 'lucide-react';
import { useSafeCircle } from '../context/SafeCircleContext';

export const PrivateChatPage: React.FC = () => {
  const {
    navigate,
    sessions,
    activeSessionId,
    chatPerspective,
    setChatPerspective,
    networkOffline,
    setNetworkOffline,
    sendChatMessage,
    retryFailedMessage,
    endChatSession,
    submitSessionFeedback,
    skipSessionFeedback,
    submitSafetyReport,
    helplines,
    pushToast,
  } = useSafeCircle();

  const session = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const activeHelplines = helplines.filter((h) => h.status === 'Active');

  const [inputText, setInputText] = useState('');
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState('Boundary violation or clinical advice');
  const [reportDetails, setReportDetails] = useState('');
  const [reportReceipt, setReportReceipt] = useState<{
    caseId: string;
    deduplicated: boolean;
  } | null>(null);

  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [helpfulChoice, setHelpfulChoice] = useState<boolean | null>(null);
  const [starRating, setStarRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  const streamEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    streamEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.messages.length]);

  if (!session) return null;

  const isEnded = session.state === 'Ended';
  const myPseudonym =
    chatPerspective === 'talker' ? session.talkerPseudonym : session.listenerPseudonym;
  const peerPseudonym =
    chatPerspective === 'talker' ? session.listenerPseudonym : session.talkerPseudonym;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const res = sendChatMessage(session.id, inputText);
    if (!res.ok && res.error) {
      pushToast('error', res.error);
      return;
    }
    setInputText('');
  };

  const handleEndSession = () => {
    endChatSession(session.id, chatPerspective === 'talker' ? 'Talker' : 'Listener');
    setFeedbackModalOpen(true);
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitSafetyReport({
      sessionId: session.id,
      reportedPseudonym: peerPseudonym,
      category: reportCategory,
      details: reportDetails,
    });
    setReportReceipt(res);
    setReportDetails('');
  };

  const handleSubmitFeedback = () => {
    submitSessionFeedback(
      session.id,
      helpfulChoice === null ? true : helpfulChoice,
      starRating,
      feedbackComment
    );
    setFeedbackModalOpen(false);
    navigate(chatPerspective === 'talker' ? 'talker-dashboard' : 'listener-availability');
  };

  const handleSkipFeedback = () => {
    skipSessionFeedback(session.id);
    setFeedbackModalOpen(false);
    navigate(chatPerspective === 'talker' ? 'talker-dashboard' : 'listener-availability');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Top Session Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() =>
                navigate(chatPerspective === 'talker' ? 'talker-dashboard' : 'listener-availability')
              }
              className="inline-flex items-center gap-2 text-light-primary whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-primary text-light-on-primary">
                <Shield className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="font-title text-title-md text-light-primary">SafeCircle</span>
            </button>
            <span className="text-light-outline-variant" aria-hidden="true">
              |
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-mono-md text-light-secondary bg-light-secondary-container px-2 py-0.5 rounded-sm shrink-0">
                {peerPseudonym}
              </span>
              <span className="hidden sm:inline font-body text-body-md text-light-on-surface-variant truncate">
                {chatPerspective === 'talker' ? 'Approved Listener' : 'Talker'} · {session.language} ·{' '}
                {session.topic}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setReportReceipt(null);
                setReportModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 font-label text-label-lg whitespace-nowrap"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              <span>Report concern</span>
            </button>

            {!isEnded ? (
              <button
                type="button"
                onClick={handleEndSession}
                className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-light-error text-light-on-error hover:opacity-90 font-label text-label-lg whitespace-nowrap"
              >
                End session
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    chatPerspective === 'talker' ? 'talker-dashboard' : 'listener-availability'
                  )
                }
                className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap"
              >
                Return to workspace
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2-Column Chat + Safety Sidebar */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chat Stream Column */}
        <section className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg flex flex-col min-h-[640px] max-h-[760px]">
          {/* Session Status Strip */}
          <div className="px-6 py-3 border-b border-light-outline-variant bg-light-surface-container-low rounded-t-lg flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {networkOffline ? (
                <WifiOff className="w-4 h-4 text-light-error" aria-hidden="true" />
              ) : (
                <Wifi className="w-4 h-4 text-light-secondary" aria-hidden="true" />
              )}
              <span
                className={`font-label text-label-md ${
                  isEnded
                    ? 'text-light-on-surface-variant'
                    : networkOffline
                    ? 'text-light-error'
                    : 'text-light-secondary'
                }`}
              >
                {isEnded
                  ? `Session ended · Closed transcript (#${session.id})`
                  : networkOffline
                  ? 'Connection interrupted · Reconnecting...'
                  : `Connected · Private text session (#${session.id})`}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setNetworkOffline(!networkOffline)}
                className="font-label text-label-md text-light-primary hover:underline"
              >
                {networkOffline ? 'Reconnect now' : 'Test reconnect'}
              </button>
              <span className="text-light-outline-variant" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                You: {myPseudonym}
              </span>
            </div>
          </div>

          {/* Message Stream */}
          <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto">
            {session.messages.map((msg) => {
              if (msg.senderRole === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="self-center px-4 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-center"
                  >
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              const isMine = msg.senderRole === chatPerspective;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1 max-w-[78%] ${
                    isMine ? 'items-end self-end' : 'items-start self-start'
                  }`}
                >
                  <div
                    className={`rounded-lg px-4 py-2.5 ${
                      isMine
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface'
                    }`}
                  >
                    <p className="font-body text-body-lg">{msg.text}</p>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    <span>
                      {isMine
                        ? `${msg.deliveryState || 'Delivered'} · ${msg.timestamp}`
                        : `${msg.senderPseudonym} · ${msg.timestamp}`}
                    </span>
                    {isMine && msg.deliveryState === 'Failed' && (
                      <button
                        type="button"
                        onClick={() => retryFailedMessage(session.id, msg.id)}
                        className="inline-flex items-center gap-1 font-label text-label-md text-light-error hover:underline"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={streamEndRef} />
          </div>

          {/* Composer or Closed Banner */}
          {isEnded ? (
            <div className="p-4 border-t border-light-outline-variant bg-light-surface-container-low rounded-b-lg flex flex-wrap items-center justify-between gap-3">
              <p className="font-body text-body-md text-light-on-surface-variant">
                This session has ended. New messages cannot be sent.
              </p>
              {!session.feedback && (
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(true)}
                  className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Rate session
                </button>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleSend}
              className="p-4 border-t border-light-outline-variant bg-light-surface-container-low rounded-b-lg flex items-center gap-2.5"
            >
              <label htmlFor="chatInput" className="sr-only">
                Write a message
              </label>
              <input
                id="chatInput"
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Write a message to ${peerPseudonym}...`}
                className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-lg px-5 py-2.5 focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>Send</span>
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          )}
        </section>

        {/* Safety & Boundaries Sidebar */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
              <h2 className="font-title text-title-md text-light-on-surface">
                Peer-support boundaries
              </h2>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Volunteer listeners offer respectful human listening, not therapy, diagnosis, or medical advice. You can end this chat anytime without explanation.
            </p>
          </article>

          <div
            role="alert"
            className="flex flex-col gap-3 p-6 rounded-md bg-light-error-container text-light-on-error-container"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="font-title text-title-md">Crisis &amp; urgent support</h2>
            </div>
            <p className="font-body text-body-md">
              SafeCircle cannot dispatch emergency help. If you are in immediate danger, please call local emergency services or a verified helpline.
            </p>
            <div className="bg-light-surface-container-lowest text-light-on-surface rounded-md p-4 flex flex-col gap-2">
              {activeHelplines.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md">{h.name.replace(' Mental Health Helpline', ' Helpline').replace(' Response Support', '')}</span>
                  <a
                    href={`tel:${h.number}`}
                    className={`inline-flex items-center gap-1 font-mono text-mono-md tabular-nums hover:underline ${
                      h.isEmergency ? 'text-light-error' : 'text-light-primary'
                    }`}
                  >
                    <PhoneCall className="w-3 h-3" aria-hidden="true" />
                    <span>{h.number}</span>
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Perspective switcher for evaluating Talker & Listener session experience */}
          <article className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Participant perspective
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-light-surface-container rounded-lg">
              <button
                type="button"
                onClick={() => setChatPerspective('talker')}
                className={`py-1.5 px-3 rounded-md font-label text-label-md transition-colors ${
                  chatPerspective === 'talker'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                Talker ({session.talkerPseudonym.split('-')[0]})
              </button>
              <button
                type="button"
                onClick={() => setChatPerspective('listener')}
                className={`py-1.5 px-3 rounded-md font-label text-label-md transition-colors ${
                  chatPerspective === 'listener'
                    ? 'bg-light-surface-container-lowest text-light-secondary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                Listener ({session.listenerPseudonym.split('-')[0]})
              </button>
            </div>
          </article>
        </aside>
      </main>

      {/* Report Concern Modal (FR-SAFE-01, FR-SAFE-02) */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reportModalTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-md w-full p-6 flex flex-col gap-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="reportModalTitle" className="font-headline text-headline-sm text-light-primary">
                Report a safety concern
              </h2>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportReceipt ? (
              <div className="flex flex-col gap-4">
                <div className="p-4 rounded-md bg-light-secondary-container text-light-on-secondary-container font-body text-body-md">
                  {reportReceipt.deduplicated
                    ? `Your report was linked to existing Trust & Safety Case #${reportReceipt.caseId} without creating duplicate records.`
                    : `Report recorded as Trust & Safety Case #${reportReceipt.caseId}. Your legal identity remains protected.`}
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  You may continue or end this session at any time. If you need immediate crisis help, call 1800-599-0019, 14416, or 112.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReportModalOpen(false);
                      navigate('admin-safety');
                    }}
                    className="px-4 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-light-primary"
                  >
                    Inspect in Admin Queue
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="flex flex-col gap-4">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Submitting a report creates a restricted Trust &amp; Safety case without exposing your legal identity or forcing you to end the session.
                </p>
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
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-5 py-2 rounded-full border border-light-outline-variant font-label text-label-lg text-light-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-light-error text-light-on-error font-label text-label-lg"
                  >
                    Submit report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Post-Session Feedback Modal (FR-FEED-01) */}
      {feedbackModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedbackModalTitle"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-md w-full p-6 flex flex-col gap-4 shadow-lg">
            <h2 id="feedbackModalTitle" className="font-headline text-headline-sm text-light-primary">
              Session ended · How did it feel?
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Your feedback helps us keep peer support safe and helpful. Skipping is always okay.
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setHelpfulChoice(true)}
                className={`flex-1 py-2.5 px-4 rounded-full border font-label text-label-lg transition-colors ${
                  helpfulChoice === true
                    ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                    : 'border-light-outline-variant text-light-on-surface hover:border-light-secondary'
                }`}
              >
                Helpful
              </button>
              <button
                type="button"
                onClick={() => setHelpfulChoice(false)}
                className={`flex-1 py-2.5 px-4 rounded-full border font-label text-label-lg transition-colors ${
                  helpfulChoice === false
                    ? 'bg-light-surface-container-high text-light-on-surface border-light-primary'
                    : 'border-light-outline-variant text-light-on-surface'
                }`}
              >
                Not helpful
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Optional rating (1–5)
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setStarRating(num)}
                    className={`w-8 h-8 rounded-full font-mono text-mono-md tabular-nums transition-colors ${
                      starRating >= num
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={2}
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              placeholder="Optional note (kept private for quality review)..."
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md p-3"
            />

            <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setFeedbackModalOpen(false);
                  setReportReceipt(null);
                  setReportModalOpen(true);
                }}
                className="font-label text-label-md text-light-error hover:underline"
              >
                Report an issue
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSkipFeedback}
                  className="px-4 py-2 rounded-full border border-light-outline-variant font-label text-label-lg text-light-primary"
                >
                  Skip &amp; exit
                </button>
                <button
                  type="button"
                  onClick={handleSubmitFeedback}
                  className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
                >
                  Submit feedback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
