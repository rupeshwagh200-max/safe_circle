import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Plus,
  Server,
  Database,
  Shield,
  Activity,
} from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { useSafeCircle } from '../context/SafeCircleContext';
import { AccountStatus } from '../types/safecircle';

type OpsTab = 'review' | 'accounts' | 'config' | 'architecture';

export const AdminOperationsPage: React.FC = () => {
  const {
    navigate,
    currentRole,
    weeklyHelpfulSessions,
    listenerApplications,
    reviewListenerApplication,
    auditLog,
    accountsDirectory,
    updateAccountStatus,
    privacyRequests,
    helplines,
    addOrUpdateHelpline,
    config,
    toggleLanguageConfig,
    toggleTopicConfig,
    addTopicConfig,
    updateSessionLimits,
    toggleIncidentSimulation,
  } = useSafeCircle();

  const [activeTab, setActiveTab] = useState<OpsTab>('review');
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [newTopicLabel, setNewTopicLabel] = useState('');
  const [concurrencyInput, setConcurrencyInput] = useState(config.listenerConcurrencyLimit);
  const [maxMinutesInput, setMaxMinutesInput] = useState(config.maxSessionMinutes);

  // Add Helpline form state
  const [hlName, setHlName] = useState('');
  const [hlSource, setHlSource] = useState('');
  const [hlNumber, setHlNumber] = useState('');

  const isAnalystOnly = currentRole === 'analyst';
  const pendingApps = listenerApplications.filter((a) => a.status === 'Pending');
  const reviewedApps = listenerApplications.filter(
    (a) => a.status === 'Approved' || a.status === 'Rejected'
  );

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicLabel.trim()) return;
    addTopicConfig(newTopicLabel);
    setNewTopicLabel('');
  };

  const handleAddHelpline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hlName.trim() || !hlNumber.trim()) return;
    addOrUpdateHelpline({
      id: `hl-${Date.now()}`,
      jurisdiction: 'India (Pilot)',
      name: hlName.trim(),
      source: hlSource.trim() || 'Verified mental health helpline · 24/7',
      number: hlNumber.trim(),
      hours: '24/7',
      lastReviewed: '03 Dec 2026',
      owner: 'You (OpsAdmin)',
      status: 'Active',
    });
    setHlName('');
    setHlSource('');
    setHlNumber('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="admin" />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-8">
        {/* Aggregate Operations Metrics (FR-ADM-03: no private message content) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Weekly helpful sessions
            </span>
            <span className="font-headline text-headline-lg text-light-primary tabular-nums">
              {weeklyHelpfulSessions}
            </span>
            <span className="font-body text-body-md text-light-secondary">
              76% helpful rate · Target ≥ 70%
            </span>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Match success rate
            </span>
            <span className="font-headline text-headline-lg text-light-primary tabular-nums">
              74%
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
              Median wait: 3m 40s
            </span>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Approved listeners online
            </span>
            <span className="font-headline text-headline-lg text-light-secondary tabular-nums">
              {18 + listenerApplications.filter((a) => a.status === 'Approved').length}
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
              {24 + listenerApplications.filter((a) => a.status === 'Approved').length} total approved
            </span>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Core API &amp; chat uptime
            </span>
            <span
              className={`font-headline text-headline-lg tabular-nums ${
                config.incidentSimulationActive ? 'text-light-error' : 'text-light-primary'
              }`}
            >
              {config.incidentSimulationActive ? '98.9%' : '99.8%'}
            </span>
            <span
              className={`font-body text-body-md ${
                config.incidentSimulationActive
                  ? 'text-light-error'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {config.incidentSimulationActive
                ? 'Active latency alert'
                : 'No active incidents'}
            </span>
          </article>
        </section>

        {/* Sub-navigation Tabs for Operations Modules */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-light-surface-container rounded-lg">
            {[
              { id: 'review', label: 'Listener review & audit' },
              { id: 'accounts', label: 'Accounts & privacy queue' },
              { id: 'config', label: 'Helplines & config' },
              { id: 'architecture', label: 'System health & architecture' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as OpsTab)}
                  className={`px-4 py-1.5 rounded-md font-label text-label-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="font-body text-body-md text-light-on-surface-variant">
            Aggregate analytics only · Private chat transcripts are excluded
          </span>
        </div>

        {/* TAB 1: Listener Review & Immutable Audit Trail (Default view matching Stitch) */}
        {activeTab === 'review' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                <h1 className="font-headline text-headline-md text-light-primary">
                  Pending listener applications
                </h1>
                <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                  {pendingApps.length} pending
                </span>
              </header>

              {isAnalystOnly && (
                <div className="p-4 rounded-md bg-warning-container text-on-warning-container font-body text-body-md">
                  Analyst role has read-only aggregate permissions. Switch role in the top bar to approve or reject applications.
                </div>
              )}

              <div className="divide-y divide-light-outline-variant">
                {pendingApps.length === 0 ? (
                  <p className="py-6 font-body text-body-md text-light-on-surface-variant text-center">
                    All submitted listener applications have been reviewed.
                  </p>
                ) : (
                  pendingApps.map((app) => (
                    <div key={app.id} className="py-4 first:pt-1 flex flex-col gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-title text-title-md text-light-on-surface">
                            Applicant #{app.id} · {app.pseudonym}
                          </p>
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            Languages: {app.languages.join(', ')} · Quiz: {app.quizScore}/{app.quizTotal}{' '}
                            {app.quizPassed ? 'Passed' : 'Not passed'} · Training {app.trainingVersion}
                          </p>
                          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                            {app.motivationSummary}
                          </p>
                        </div>
                        <span className="font-label text-label-md text-light-secondary">
                          Ready for review
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={decisionNotes[app.id] || ''}
                          onChange={(e) =>
                            setDecisionNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Optional review rationale (recorded in audit log)..."
                          disabled={isAnalystOnly}
                          className="flex-1 rounded-md border border-light-outline-variant px-3 py-1.5 font-body text-body-md disabled:opacity-50"
                        />
                        <div className="flex items-center justify-end gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isAnalystOnly}
                            onClick={() =>
                              reviewListenerApplication(
                                app.id,
                                'Rejected',
                                decisionNotes[app.id] || ''
                              )
                            }
                            className="px-4 py-1.5 rounded-full border border-light-outline-variant font-label text-label-md text-light-error hover:bg-light-error-container disabled:opacity-50 whitespace-nowrap"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={isAnalystOnly}
                            onClick={() =>
                              reviewListenerApplication(
                                app.id,
                                'Approved',
                                decisionNotes[app.id] || ''
                              )
                            }
                            className="px-4 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-50 whitespace-nowrap"
                          >
                            Approve listener
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}

                {reviewedApps.map((app) => (
                  <div
                    key={app.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-2 text-body-md"
                  >
                    <span className="text-light-on-surface">
                      Applicant #{app.id} · {app.pseudonym} —{' '}
                      <strong
                        className={
                          app.status === 'Approved' ? 'text-light-secondary' : 'text-light-error'
                        }
                      >
                        {app.status}
                      </strong>
                    </span>
                    <span className="font-mono text-mono-md text-light-secondary">
                      Audit logged
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Immutable Audit Trail (FR-ADM-04) */}
            <aside className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Immutable audit trail
                </h2>
                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                  {auditLog.length} events
                </span>
              </div>
              <div className="divide-y divide-light-outline-variant max-h-[420px] overflow-y-auto pr-1">
                {auditLog.map((entry) => (
                  <div key={entry.id} className="py-3 first:pt-0 flex flex-col gap-1">
                    <p className="font-body text-body-md text-light-on-surface">{entry.action}</p>
                    {entry.reason && (
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        Rationale: {entry.reason}
                      </p>
                    )}
                    <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                      {entry.actor} ({entry.role}) · {entry.timestamp}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => navigate('admin-safety')}
                className="text-center px-5 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container-low"
              >
                Open Safety Case Queue
              </button>
            </aside>
          </div>
        )}

        {/* TAB 2: User Accounts & Privacy Requests (FR-ADM-01, FR-USER-03) */}
        {activeTab === 'accounts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <header className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
                <h2 className="font-headline text-headline-md text-light-primary">
                  User accounts (Pseudonymized view)
                </h2>
                <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                  {accountsDirectory.length} accounts
                </span>
              </header>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
                      <th className="py-2 pr-4">Pseudonym</th>
                      <th className="py-2 pr-4">Role</th>
                      <th className="py-2 pr-4">Consent</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                    {accountsDirectory.map((acc) => (
                      <tr key={acc.id}>
                        <td className="py-3 pr-4 font-mono text-mono-md text-light-primary">
                          {acc.pseudonym}
                        </td>
                        <td className="py-3 pr-4 text-light-on-surface-variant">{acc.role}</td>
                        <td className="py-3 pr-4 font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                          {acc.consentVersion}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`font-label text-label-md ${
                              acc.status === 'Active'
                                ? 'text-light-secondary'
                                : acc.status === 'Suspended'
                                ? 'text-light-error'
                                : 'text-warning'
                            }`}
                          >
                            {acc.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <select
                            aria-label={`Change status for ${acc.pseudonym}`}
                            disabled={isAnalystOnly}
                            value={acc.status}
                            onChange={(e) =>
                              updateAccountStatus(
                                acc.id,
                                e.target.value as AccountStatus,
                                'Updated via Admin Account Management'
                              )
                            }
                            className="rounded-md border border-light-outline-variant px-2 py-1 font-label text-label-md disabled:opacity-50"
                          >
                            <option value="Active">Active</option>
                            <option value="Restricted">Restricted</option>
                            <option value="Suspended">Suspended</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <aside className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Data export &amp; deletion queue
              </h2>
              {privacyRequests.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant">
                  No active user export or deletion requests. Trigger one from the Talker Dashboard to see retention-aware processing here.
                </p>
              ) : (
                <div className="divide-y divide-light-outline-variant">
                  {privacyRequests.map((req) => (
                    <div key={req.id} className="py-3 first:pt-0 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-mono-md text-light-primary tabular-nums">
                          #{req.id} · {req.type}
                        </span>
                        <span className="font-label text-label-md text-warning">
                          {req.status}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {req.pseudonym} · {req.note}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        )}

        {/* TAB 3: Helplines & Platform Configuration (FR-OPS-01, FR-SAFE-03) */}
        {activeTab === 'config' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-5">
              <h2 className="font-headline text-headline-md text-light-primary">
                Languages, topics &amp; session limits
              </h2>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-light-on-surface">
                  Supported matching languages
                </span>
                <div className="flex flex-wrap gap-2">
                  {config.supportedLanguages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      disabled={isAnalystOnly}
                      onClick={() => toggleLanguageConfig(lang.code)}
                      className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors disabled:opacity-50 ${
                        lang.enabled
                          ? 'bg-light-secondary-container text-light-on-secondary-container border border-light-secondary'
                          : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant line-through'
                      }`}
                    >
                      {lang.code}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant">
                <span className="font-label text-label-md text-light-on-surface">
                  Supported conversation topics
                </span>
                <div className="flex flex-wrap gap-2">
                  {config.supportedTopics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      disabled={isAnalystOnly}
                      onClick={() => toggleTopicConfig(topic.id)}
                      className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors disabled:opacity-50 ${
                        topic.enabled
                          ? 'bg-light-secondary-container text-light-on-secondary-container border border-light-secondary'
                          : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant line-through'
                      }`}
                    >
                      {topic.label}
                    </button>
                  ))}
                </div>
                <form onSubmit={handleAddTopic} className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    value={newTopicLabel}
                    onChange={(e) => setNewTopicLabel(e.target.value)}
                    disabled={isAnalystOnly}
                    placeholder="Add new topic (e.g., Career uncertainty)"
                    className="flex-1 rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isAnalystOnly}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </form>
              </div>

              <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-3">
                <span className="font-label text-label-md text-light-on-surface">
                  Session concurrency &amp; duration guardrails
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      Max concurrent sessions / listener
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={3}
                      value={concurrencyInput}
                      onChange={(e) => setConcurrencyInput(Number(e.target.value))}
                      className="rounded-md border border-light-outline-variant px-3 py-1.5 font-mono text-mono-md tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      Max session duration (min)
                    </span>
                    <input
                      type="number"
                      min={15}
                      max={120}
                      value={maxMinutesInput}
                      onChange={(e) => setMaxMinutesInput(Number(e.target.value))}
                      className="rounded-md border border-light-outline-variant px-3 py-1.5 font-mono text-mono-md tabular-nums"
                    />
                  </label>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isAnalystOnly}
                    onClick={() => updateSessionLimits(concurrencyInput, maxMinutesInput)}
                    className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-50"
                  >
                    Save limits
                  </button>
                </div>
              </div>
            </section>

            {/* Verified Helpline Directory Governance (FR-SAFE-03) */}
            <section className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-light-primary">
                  Verified helpline directory
                </h2>
                <span className="font-label text-label-md text-light-secondary">
                  Synced to Landing &amp; Chat
                </span>
              </div>

              <div className="divide-y divide-light-outline-variant">
                {helplines.map((h) => (
                  <div key={h.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">{h.name}</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {h.source} · Reviewed {h.lastReviewed} by {h.owner}
                      </p>
                    </div>
                    <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
                      {h.number}
                    </span>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddHelpline}
                className="pt-4 border-t border-light-outline-variant flex flex-col gap-3"
              >
                <span className="font-label text-label-md text-light-on-surface">
                  Add verified local helpline
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={hlName}
                    onChange={(e) => setHlName(e.target.value)}
                    disabled={isAnalystOnly}
                    placeholder="Helpline name"
                    className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:opacity-50"
                  />
                  <input
                    type="text"
                    value={hlNumber}
                    onChange={(e) => setHlNumber(e.target.value)}
                    disabled={isAnalystOnly}
                    placeholder="Phone number (e.g., 9152987821)"
                    className="rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-md disabled:opacity-50"
                  />
                </div>
                <input
                  type="text"
                  value={hlSource}
                  onChange={(e) => setHlSource(e.target.value)}
                  disabled={isAnalystOnly}
                  placeholder="Official authority & operating hours"
                  className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:opacity-50"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isAnalystOnly}
                    className="px-5 py-2 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-md disabled:opacity-50"
                  >
                    Verify &amp; publish helpline
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* TAB 4: System Health & Production Architecture Diagram (FR-OPS-02) */}
        {activeTab === 'architecture' && (
          <div className="flex flex-col gap-6">
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-headline text-headline-md text-light-primary">
                    Service health &amp; recovery readiness
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Pilot operating window: {config.pilotHours} · Backup targets: RPO ≤ 24h · RTO ≤ 8h
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleIncidentSimulation}
                  className={`px-4 py-2 rounded-full font-label text-label-md border ${
                    config.incidentSimulationActive
                      ? 'bg-light-secondary text-light-on-secondary border-light-secondary'
                      : 'bg-light-error-container text-light-on-error-container border-light-error/30'
                  }`}
                >
                  {config.incidentSimulationActive
                    ? 'Resolve simulated alert'
                    : 'Test incident alert'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    icon: Server,
                    title: 'API Layer & Edge WAF',
                    status: 'Healthy · 99.9%',
                    detail: 'Cloudflare WAF + TLS 1.3 + JWT RBAC',
                    alert: false,
                  },
                  {
                    icon: Activity,
                    title: 'Matching & WebSocket Chat',
                    status: config.incidentSimulationActive
                      ? 'Degraded · High wait'
                      : 'Healthy · 142ms p95',
                    detail: 'Redis Pub/Sub + 1:1 session isolation',
                    alert: config.incidentSimulationActive,
                  },
                  {
                    icon: Database,
                    title: 'MongoDB & Redis Stores',
                    status: 'Healthy · Encrypted',
                    detail: 'TLS + KMS at-rest + automated backups',
                    alert: false,
                  },
                  {
                    icon: Shield,
                    title: 'Immutable Audit & IAM',
                    status: 'Active · MFA enforced',
                    detail: 'Append-only WORM audit trail verified',
                    alert: false,
                  },
                ].map((svc) => {
                  const Icon = svc.icon;
                  return (
                    <div
                      key={svc.title}
                      className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <Icon
                          className={`w-5 h-5 ${
                            svc.alert ? 'text-light-error' : 'text-light-primary'
                          }`}
                          aria-hidden="true"
                        />
                        {svc.alert ? (
                          <AlertTriangle className="w-4 h-4 text-light-error" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                        )}
                      </div>
                      <p className="font-title text-title-md text-light-on-surface">{svc.title}</p>
                      <p
                        className={`font-label text-label-md ${
                          svc.alert ? 'text-light-error' : 'text-light-secondary'
                        }`}
                      >
                        {svc.status}
                      </p>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {svc.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-primary">
                  SafeCircle Production-Grade System Architecture
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  End-to-end topology spanning Clients, Public Edge, API Layer, Core Services, Data Stores, and Security &amp; Observability.
                </p>
              </div>
              <div className="rounded-md overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-12-03_at_12.40.55_PM_0febfd71.jpeg"
                  alt="SafeCircle Production-Grade System Architecture diagram"
                  className="w-full h-auto object-contain"
                />
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
