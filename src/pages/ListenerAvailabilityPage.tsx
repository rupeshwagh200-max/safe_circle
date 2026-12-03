import React, { useState } from 'react';
import { Inbox, ShieldCheck, AlertCircle } from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { useSafeCircle } from '../context/SafeCircleContext';

export const ListenerAvailabilityPage: React.FC = () => {
  const {
    navigate,
    config,
    listenerOnline,
    toggleListenerAvailability,
    incomingOffers,
    acceptMatchOffer,
    declineMatchOffer,
    simulateNextOffer,
    pointsLedger,
    setChatPerspective,
    sessions,
  } = useSafeCircle();

  const [acceptError, setAcceptError] = useState<string | null>(null);

  const totalPoints = pointsLedger.reduce((sum, entry) => sum + entry.points, 0);
  const currentOffer = incomingOffers[0] || null;
  const activeListenerSessions = sessions.filter(
    (s) => s.state === 'Active' && s.listenerPseudonym === 'WarmHarbor-19'
  );

  const handleAccept = (requestId: string) => {
    setAcceptError(null);
    const res = acceptMatchOffer(requestId);
    if (!res.ok) {
      setAcceptError(res.error || 'Unable to accept request.');
      return;
    }
    setChatPerspective('listener');
    navigate('private-chat');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="listener" />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-8">
        {/* Availability Control Bar (FR-LIST-04) */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-headline text-headline-md text-light-primary">
                Listener availability
              </h1>
              <span
                className={`px-3.5 py-0.5 rounded-full font-label text-label-md ${
                  listenerOnline
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'bg-light-surface-container-high text-light-on-surface'
                }`}
              >
                {listenerOnline
                  ? `Online · Accepting ${config.listenerConcurrencyLimit} session`
                  : 'Offline · Paused'}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Languages: English, Hindi · Concurrency limit: {config.listenerConcurrencyLimit} active session at a time · Active now: {activeListenerSessions.length}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleListenerAvailability}
            className="px-6 py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-lg whitespace-nowrap shrink-0"
          >
            {listenerOnline ? 'Go offline' : 'Go online'}
          </button>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Incoming Request Queue (Limited Context per FR-LIST-05) */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-light-primary">
                Incoming match offer
              </h2>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Limited context only · No legal identity shared
              </span>
            </div>

            {acceptError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-4 rounded-md bg-light-error-container text-light-on-error-container font-body text-body-md"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{acceptError}</span>
              </div>
            )}

            {!listenerOnline ? (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-8 text-center flex flex-col items-center gap-3">
                <Inbox className="w-7 h-7 text-light-on-surface-variant" aria-hidden="true" />
                <p className="font-title text-title-md text-light-on-surface">
                  You are currently offline
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                  Take whatever time you need to rest. Switch back online when you feel ready to receive a compatible peer request.
                </p>
                <button
                  type="button"
                  onClick={toggleListenerAvailability}
                  className="mt-1 px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Go online
                </button>
              </div>
            ) : currentOffer ? (
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
                <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-mono-md text-light-primary bg-light-surface-container-low px-2 py-0.5 rounded-sm">
                      {currentOffer.talkerPseudonym}
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                      {currentOffer.waitingDisplay} · #{currentOffer.id}
                    </span>
                  </div>
                  <span className="font-label text-label-md text-light-secondary">
                    Text only
                  </span>
                </header>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="font-label text-label-md text-light-on-surface-variant">Topic</p>
                    <p className="font-title text-title-md text-light-on-surface">
                      {currentOffer.topic}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-md text-light-on-surface-variant">
                      Language
                    </p>
                    <p className="font-title text-title-md text-light-on-surface">
                      {currentOffer.language}
                    </p>
                  </div>
                </div>

                <p className="font-body text-body-md text-light-on-surface-variant">
                  Declining returns this request to the eligible queue without penalty to your standing.
                </p>

                <footer className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => declineMatchOffer(currentOffer.id)}
                    className="px-6 py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-lg"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAccept(currentOffer.id)}
                    className="px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg"
                  >
                    Accept &amp; open chat
                  </button>
                </footer>
              </article>
            ) : (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-8 text-center flex flex-col items-center gap-3">
                <Inbox className="w-7 h-7 text-light-on-surface-variant" aria-hidden="true" />
                <p className="font-title text-title-md text-light-on-surface">
                  No active match offers
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  You will see the next compatible Talker request here while online.
                </p>
                <button
                  type="button"
                  onClick={simulateNextOffer}
                  className="mt-1 px-5 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-primary hover:bg-light-surface-container"
                >
                  Simulate next offer
                </button>
              </div>
            )}

            {/* Listener Self-Care & Boundaries Note */}
            <article className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-5 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="font-title text-title-md text-light-on-surface">
                  Volunteer wellbeing &amp; scope reminder
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  You are never obligated to stay in a conversation that feels unsafe or beyond peer listening. Use &ldquo;Report concern&rdquo; or &ldquo;End session&rdquo; inside any chat whenever needed.
                </p>
              </div>
            </article>
          </section>

          {/* Non-Monetary Recognition Points Ledger (FR-REWARD-01 / 02) */}
          <aside className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Recognition points
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Non-monetary volunteer recognition only
                </p>
              </div>
              <span className="font-headline text-headline-md text-light-secondary tabular-nums">
                {totalPoints} pts
              </span>
            </header>

            <div className="divide-y divide-light-outline-variant">
              {pointsLedger.map((entry) => (
                <div
                  key={entry.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-body text-body-md text-light-on-surface">
                      {entry.description}
                    </p>
                    <p className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                      {entry.date}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-secondary tabular-nums shrink-0">
                    +{entry.points} pts
                  </span>
                </div>
              ))}
            </div>

            <p className="pt-3 border-t border-light-outline-variant font-body text-body-md text-light-on-surface-variant">
              Points are awarded once per unique completed session and cannot be redeemed for cash or financial value.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
};
