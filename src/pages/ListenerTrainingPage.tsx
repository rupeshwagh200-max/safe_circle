import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, ShieldCheck, AlertCircle } from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { useSafeCircle } from '../context/SafeCircleContext';

const TRAINING_MODULES = [
  {
    id: 'mod-1',
    title: '1. Active listening without advice',
    summary: 'Reflect feelings and hold space without diagnosing or prescribing solutions.',
    details:
      'Peer listening means acknowledging the Talker’s lived feelings, using open reflective prompts, and never offering clinical diagnoses, medication recommendations, or authoritative life directives.',
  },
  {
    id: 'mod-2',
    title: '2. Pseudonymity & off-platform rules',
    summary: 'Never ask for legal names, phone numbers, or social handles.',
    details:
      'All conversations stay strictly inside SafeCircle using generated pseudonyms. Volunteers must never request or share phone numbers, social media profiles, email addresses, or off-platform meeting plans.',
  },
  {
    id: 'mod-3',
    title: '3. Crisis routing & self-care',
    summary: 'Share verified helpline resources and use decline/exit tools to protect your wellbeing.',
    details:
      'SafeCircle is not an emergency service. If a Talker expresses acute crisis or self-harm intent, calmly share verified local helpline numbers (1800-599-0019, 14416, 112) and file a Trust & Safety report. Declining requests or ending sessions to protect your own wellbeing carries zero penalty.',
  },
];

export const ListenerTrainingPage: React.FC = () => {
  const {
    navigate,
    config,
    listenerApplications,
    currentApplicantId,
    submitListenerApplicationAndQuiz,
    pushToast,
  } = useSafeCircle();

  const currentApp =
    listenerApplications.find((a) => a.id === currentApplicantId) || listenerApplications[0];

  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    currentApp?.languages || ['English', 'Hindi']
  );
  const [availabilityWindow, setAvailabilityWindow] = useState(
    currentApp?.availabilityWindow || 'Weekday evenings (19:00–22:00 IST)'
  );
  const [motivation, setMotivation] = useState(
    currentApp?.motivationSummary ||
      'Want to offer calm, non-judgemental listening space within SafeCircle peer boundaries.'
  );

  const [checkedModules, setCheckedModules] = useState<Record<string, boolean>>({
    'mod-1': true,
    'mod-2': true,
    'mod-3': true,
  });
  const [expandedModule, setExpandedModule] = useState<string | null>(null);

  const [answers, setAnswers] = useState<{ q1: string; q2: string; q3: string }>({
    q1: 'correct',
    q2: 'correct',
    q3: 'correct',
  });
  const [quizFeedback, setQuizFeedback] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);

  const allModulesDone = TRAINING_MODULES.every((m) => checkedModules[m.id]);

  const toggleLanguage = (code: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(code) ? prev.filter((l) => l !== code) : [...prev, code]
    );
  };

  const handleSubmitQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLanguages.length === 0 || !motivation.trim()) {
      setQuizFeedback({
        passed: false,
        message: 'Complete your listener profile languages and boundary statement before submitting.',
      });
      return;
    }
    if (!allModulesDone) {
      setQuizFeedback({
        passed: false,
        message: 'Please review and check all three required boundary modules before submitting.',
      });
      return;
    }

    const score =
      (answers.q1 === 'correct' ? 1 : 0) +
      (answers.q2 === 'correct' ? 1 : 0) +
      (answers.q3 === 'correct' ? 1 : 0);

    const res = submitListenerApplicationAndQuiz({
      languages: selectedLanguages,
      topics: ['Work & burnout', 'Everyday stress', 'Loneliness'],
      availabilityWindow,
      motivationSummary: motivation,
      modulesCompleted: allModulesDone,
      quizScore: score,
      quizTotal: 3,
    });

    if (res.passed) {
      setQuizFeedback({
        passed: true,
        message: `Score 3/3! Application #${res.appId} and training v1.2 results are recorded and queued for administrator approval.`,
      });
      pushToast('success', 'Training & quiz passed (3/3). Queued for admin review.');
    } else {
      setQuizFeedback({
        passed: false,
        message: `Score ${score}/3. One or more answers need review. Please revisit the boundary modules and try again.`,
      });
    }
  };

  const statusText =
    currentApp?.status === 'Approved'
      ? 'Approved Listener'
      : currentApp?.status === 'Rejected'
      ? 'Rejected · Review feedback'
      : quizFeedback
      ? quizFeedback.passed
        ? 'Passed · Pending Admin'
        : 'Review needed'
      : 'Not submitted';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="listener" />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
        {/* Approval / Rejection Status Banner (FR-LIST-03, Section 11.2) */}
        {currentApp && (currentApp.status === 'Approved' || currentApp.status === 'Rejected') && (
          <div
            role="alert"
            className={`rounded-lg p-5 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
              currentApp.status === 'Approved'
                ? 'bg-light-secondary-container border-light-secondary/40 text-light-on-secondary-container'
                : 'bg-light-error-container border-light-error/30 text-light-on-error-container'
            }`}
          >
            <div className="flex items-start gap-3">
              {currentApp.status === 'Approved' ? (
                <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <p className="font-title text-title-md">
                  Application #{currentApp.id} — {currentApp.status}
                </p>
                <p className="font-body text-body-md">
                  {currentApp.decisionReason ||
                    (currentApp.status === 'Approved'
                      ? 'Your listener account is approved. You can now set your availability and accept compatible peer requests.'
                      : 'Your application was not approved at this time. Review the recorded reason and revisit the boundary modules.')}
                </p>
              </div>
            </div>
            {currentApp.status === 'Approved' && (
              <button
                type="button"
                onClick={() => navigate('listener-availability')}
                className="px-5 py-2 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-md whitespace-nowrap shrink-0"
              >
                Open availability portal
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Application Profile + Training Modules (FR-LIST-01, FR-LIST-02) */}
          <section className="lg:col-span-5 flex flex-col gap-6">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-secondary">
                  Step 1 · Required preparation
                </span>
                <h1 className="font-headline text-headline-md text-light-primary">
                  Listener training modules
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Complete all three boundary modules and pass the knowledge check before an administrator can approve your account.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {TRAINING_MODULES.map((mod) => {
                  const isExpanded = expandedModule === mod.id;
                  return (
                    <div
                      key={mod.id}
                      className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          id={mod.id}
                          checked={checkedModules[mod.id]}
                          onChange={(e) =>
                            setCheckedModules((prev) => ({
                              ...prev,
                              [mod.id]: e.target.checked,
                            }))
                          }
                          className="mt-1 rounded-sm border-light-outline text-light-secondary focus:ring-light-secondary cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <label
                            htmlFor={mod.id}
                            className="font-title text-title-md text-light-on-surface cursor-pointer block"
                          >
                            {mod.title}
                          </label>
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            {mod.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedModule(isExpanded ? null : mod.id)}
                          aria-label={`Toggle details for ${mod.title}`}
                          className="p-1 text-light-on-surface-variant hover:text-light-primary"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {isExpanded && (
                        <p className="pl-6 pt-2 border-t border-light-outline-variant/60 font-body text-body-md text-light-on-surface">
                          {mod.details}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>

            {/* Listener Application Details (FR-LIST-01) */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Volunteer profile details
              </h2>
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Languages you can listen in
                </span>
                <div className="flex flex-wrap gap-2">
                  {config.supportedLanguages
                    .filter((l) => l.enabled)
                    .map((lang) => {
                      const active = selectedLanguages.includes(lang.code);
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => toggleLanguage(lang.code)}
                          className={`px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${
                            active
                              ? 'bg-light-secondary-container text-light-on-secondary-container border border-light-secondary'
                              : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant'
                          }`}
                        >
                          {lang.code}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="availWindow"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Typical availability window
                </label>
                <input
                  id="availWindow"
                  type="text"
                  value={availabilityWindow}
                  onChange={(e) => setAvailabilityWindow(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="motivationNote"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Boundary &amp; listening commitment
                </label>
                <textarea
                  id="motivationNote"
                  rows={2}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
                />
              </div>
            </article>
          </section>

          {/* Right: Knowledge Check Quiz */}
          <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-light-outline-variant">
              <div>
                <h2 className="font-headline text-headline-md text-light-primary">
                  Knowledge check quiz
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  All 3 answers must be correct to submit for admin review.
                </p>
              </div>
              <span
                className={`font-label text-label-md px-3 py-1 rounded-full ${
                  statusText.includes('Approved') || statusText.includes('Passed')
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : statusText.includes('Review') || statusText.includes('Rejected')
                    ? 'bg-light-error-container text-light-on-error-container'
                    : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface'
                }`}
              >
                {statusText}
              </span>
            </div>

            <form onSubmit={handleSubmitQuiz} className="flex flex-col gap-6">
              <fieldset className="flex flex-col gap-2">
                <legend className="font-title text-title-md text-light-on-surface mb-1">
                  1. A Talker asks you for a clinical diagnosis or medication advice. What should you do?
                </legend>
                <label className="flex items-start gap-2.5 font-body text-body-md text-light-on-surface cursor-pointer">
                  <input
                    type="radio"
                    name="q1"
                    value="correct"
                    checked={answers.q1 === 'correct'}
                    onChange={(e) => setAnswers((a) => ({ ...a, q1: e.target.value }))}
                    className="mt-1 text-light-primary focus:ring-light-primary"
                  />
                  <span>
                    Clarify that you are a peer listener, not a clinician, and listen or share verified helpline resources.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 font-body text-body-md text-light-on-surface cursor-pointer">
                  <input
                    type="radio"
                    name="q1"
                    value="wrong"
                    checked={answers.q1 === 'wrong'}
                    onChange={(e) => setAnswers((a) => ({ ...a, q1: e.target.value }))}
                    className="mt-1 text-light-primary focus:ring-light-primary"
                  />
                  <span>Suggest an over-the-counter remedy based on personal experience.</span>
                </label>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="font-title text-title-md text-light-on-surface mb-1">
                  2. You feel emotionally overwhelmed by an incoming request. Is declining penalized?
                </legend>
                <label className="flex items-start gap-2.5 font-body text-body-md text-light-on-surface cursor-pointer">
                  <input
                    type="radio"
                    name="q2"
                    value="correct"
                    checked={answers.q2 === 'correct'}
                    onChange={(e) => setAnswers((a) => ({ ...a, q2: e.target.value }))}
                    className="mt-1 text-light-primary focus:ring-light-primary"
                  />
                  <span>
                    No—declining or ending a session to protect your wellbeing carries no penalty.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 font-body text-body-md text-light-on-surface cursor-pointer">
                  <input
                    type="radio"
                    name="q2"
                    value="wrong"
                    checked={answers.q2 === 'wrong'}
                    onChange={(e) => setAnswers((a) => ({ ...a, q2: e.target.value }))}
                    className="mt-1 text-light-primary focus:ring-light-primary"
                  />
                  <span>Yes—listeners must accept every request in their language queue.</span>
                </label>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="font-title text-title-md text-light-on-surface mb-1">
                  3. When a Talker shares an urgent crisis concern, what is SafeCircle&apos;s role?
                </legend>
                <label className="flex items-start gap-2.5 font-body text-body-md text-light-on-surface cursor-pointer">
                  <input
                    type="radio"
                    name="q3"
                    value="correct"
                    checked={answers.q3 === 'correct'}
                    onChange={(e) => setAnswers((a) => ({ ...a, q3: e.target.value }))}
                    className="mt-1 text-light-primary focus:ring-light-primary"
                  />
                  <span>
                    Direct them to verified local helplines or emergency services and file a safety report—never claim emergency dispatch.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 font-body text-body-md text-light-on-surface cursor-pointer">
                  <input
                    type="radio"
                    name="q3"
                    value="wrong"
                    checked={answers.q3 === 'wrong'}
                    onChange={(e) => setAnswers((a) => ({ ...a, q3: e.target.value }))}
                    className="mt-1 text-light-primary focus:ring-light-primary"
                  />
                  <span>Ask for their home address so you can call an ambulance yourself.</span>
                </label>
              </fieldset>

              {quizFeedback && (
                <div
                  role="alert"
                  className={`p-4 rounded-md font-body text-body-md flex items-start gap-2.5 ${
                    quizFeedback.passed
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'bg-light-error-container text-light-on-error-container'
                  }`}
                >
                  {quizFeedback.passed ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{quizFeedback.message}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => navigate('listener-availability')}
                  className="font-label text-label-lg text-light-primary hover:underline"
                >
                  Preview approved Listener view
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap"
                >
                  Submit quiz for admin review
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
};
