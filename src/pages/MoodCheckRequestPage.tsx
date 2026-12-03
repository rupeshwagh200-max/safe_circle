import React, { useState, useEffect } from 'react';
import { Info, Check, Clock, Hourglass } from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { HelplinesModal } from '../components/HelplinesModal';
import { useSafeCircle } from '../context/SafeCircleContext';

const MOOD_OPTIONS = [
  'Overwhelmed',
  'Lonely',
  'Anxious',
  'Just need to vent',
  'Drained',
  'Unsettled',
];

export const MoodCheckRequestPage: React.FC = () => {
  const {
    navigate,
    config,
    pendingRequest,
    submitSupportRequest,
    cancelPendingRequest,
    acceptMatchOffer,
    setChatPerspective,
    pushToast,
  } = useSafeCircle();

  const enabledLanguages = config.supportedLanguages.filter((l) => l.enabled);
  const enabledTopics = config.supportedTopics.filter((t) => t.enabled);

  const [selectedMoods, setSelectedMoods] = useState<string[]>(['Overwhelmed']);
  const [privateNote, setPrivateNote] = useState('');
  const [language, setLanguage] = useState(
    pendingRequest?.language || enabledLanguages[0]?.code || 'English'
  );
  const [topic, setTopic] = useState(
    pendingRequest?.topic || enabledTopics[0]?.label || 'Work & burnout'
  );
  const [inWaitingRoom, setInWaitingRoom] = useState<boolean>(Boolean(pendingRequest));
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [helplinesOpen, setHelplinesOpen] = useState(false);

  useEffect(() => {
    if (!inWaitingRoom) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [inWaitingRoom]);

  const toggleMood = (mood: string) => {
    setSelectedMoods((prev) =>
      prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]
    );
  };

  const handleSubmitRequest = () => {
    if (!language || !topic) {
      pushToast('error', 'Select both a preferred language and a conversation topic.');
      return;
    }
    submitSupportRequest({
      moodCheck: {
        moods: selectedMoods,
        privateNote,
        recordedAt: new Date().toTimeString().slice(0, 5),
      },
      language,
      topic,
    });
    setInWaitingRoom(true);
  };

  const handleReviseOrCancel = () => {
    cancelPendingRequest();
    setInWaitingRoom(false);
  };

  const handleEnterMatchedSession = () => {
    if (pendingRequest) {
      const result = acceptMatchOffer(pendingRequest.id);
      if (!result.ok) {
        // Still allow viewing active chat cleanly
        setChatPerspective('talker');
        navigate('private-chat');
        return;
      }
    }
    setChatPerspective('talker');
    navigate('private-chat');
  };

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  const formattedWait = `${mins}m ${secs.toString().padStart(2, '0')}s`;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="request" onOpenHelplines={() => setHelplinesOpen(true)} />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-8">
        {!inWaitingRoom ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Step 1: Non-Diagnostic Mood Check (FR-CORE-01, FR-SAFE-05) */}
            <section className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-secondary">
                  Step 1 · Optional reflection
                </span>
                <h1 className="font-headline text-headline-md text-light-primary">
                  How are you arriving today?
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Take a moment to check in with yourself before starting a conversation.
                </p>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="Current mood reflection">
                {MOOD_OPTIONS.map((mood) => {
                  const pressed = selectedMoods.includes(mood);
                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => toggleMood(mood)}
                      aria-pressed={pressed}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-md transition-colors ${
                        pressed
                          ? 'bg-light-secondary-container text-light-on-secondary-container border border-light-secondary'
                          : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                      }`}
                    >
                      {pressed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{mood}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="reflectionNote" className="font-label text-label-md text-light-on-surface">
                  Private note (optional, not shared)
                </label>
                <textarea
                  id="reflectionNote"
                  rows={3}
                  value={privateNote}
                  onChange={(e) => setPrivateNote(e.target.value)}
                  placeholder="A few words for yourself about what's on your mind..."
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md p-3 focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                />
              </div>

              <div
                role="alert"
                className="flex items-start gap-2.5 p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface"
              >
                <Info className="w-4 h-4 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-body text-body-md text-light-on-surface-variant">
                  This mood check is a personal reflection—not a clinical diagnosis, risk score, or automated crisis assessment.
                </p>
              </div>
            </section>

            {/* Step 2: Language, Topic & Submit (FR-CORE-02, FR-CORE-03) */}
            <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-secondary">
                  Step 2 · Matching preferences
                </span>
                <h2 className="font-headline text-headline-md text-light-primary">
                  Choose your language and topic
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Only your selected topic, language, and pseudonym are shown to an eligible volunteer listener.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="languageSelect" className="font-label text-label-lg text-light-on-surface">
                  Preferred language
                </label>
                <select
                  id="languageSelect"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full sm:w-72 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-lg py-2.5 px-4 focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                >
                  {enabledLanguages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-lg text-light-on-surface">
                  Conversation topic
                </span>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Conversation topic">
                  {enabledTopics.map((item) => {
                    const selected = topic === item.label;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTopic(item.label)}
                        aria-pressed={selected}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-md transition-colors ${
                          selected
                            ? 'bg-light-secondary-container text-light-on-secondary-container border border-light-secondary'
                            : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-light-surface-container-low rounded-md p-4 flex items-start gap-3 border border-light-outline-variant">
                <Clock className="w-5 h-5 text-light-on-surface-variant shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <p className="font-title text-title-md text-light-on-surface">
                    Honest matching wait
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Matching depends on trained volunteer listeners currently online in your language and may take a few minutes. You can revise or cancel your request at any time.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Chat mode: Private text-only
                </span>
                <button
                  type="button"
                  onClick={handleSubmitRequest}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap"
                >
                  Find a peer listener
                </button>
              </div>
            </section>
          </div>
        ) : (
          /* Waiting Room State (FR-CORE-03, FR-CORE-04, Section 11.5) */
          <div className="max-w-xl mx-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 flex flex-col gap-6 text-center items-center">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <Hourglass className="w-7 h-7" aria-hidden="true" />
            </span>

            <div className="flex flex-col gap-1.5">
              <h1 className="font-headline text-headline-md text-light-primary">
                Looking for an available listener
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                Your request is in the queue. We cannot guarantee an immediate match, and we will notify you as soon as an approved listener accepts.
              </p>
            </div>

            <div className="w-full bg-light-surface-container-low rounded-md p-4 flex items-center justify-between text-left border border-light-outline-variant">
              <div>
                <p className="font-label text-label-md text-light-outline">
                  Selected preferences · #{pendingRequest?.id || 'REQ-910'}
                </p>
                <p className="font-title text-title-md text-light-on-surface">
                  {language} · {topic}
                </p>
              </div>
              <div className="text-right">
                <span className="block font-mono text-mono-md text-light-secondary tabular-nums">
                  Pending
                </span>
                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                  {formattedWait}
                </span>
              </div>
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant">
              Need immediate help while waiting? Access verified helplines from the top bar at any time.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReviseOrCancel}
                className="px-6 py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low"
              >
                Revise or cancel request
              </button>
              <button
                type="button"
                onClick={handleEnterMatchedSession}
                className="px-6 py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:opacity-90"
              >
                Enter matched session
              </button>
            </div>
          </div>
        )}
      </main>

      <HelplinesModal open={helplinesOpen} onClose={() => setHelplinesOpen(false)} />
    </div>
  );
};
