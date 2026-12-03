import React, { useState, useEffect } from 'react';
import { ChevronRight, ShieldAlert, Lock } from 'lucide-react';
import { LayoutHeader } from '../components/LayoutHeader';
import { useSafeCircle } from '../context/SafeCircleContext';

export const AdminSafetyQueuePage: React.FC = () => {
  const {
    currentRole,
    setCurrentRole,
    safetyCases,
    updateSafetyCase,
    logEvidenceAccess,
    logUnauthorizedAccessAttempt,
    accountsDirectory,
    updateAccountStatus,
    navigate,
  } = useSafeCircle();

  const [severityFilter, setSeverityFilter] = useState<'all' | 'High' | 'Medium' | 'Resolved'>('all');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(safetyCases[0]?.id || 'SC-4082');
  const [rationale, setRationale] = useState('');
  const [rationaleError, setRationaleError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  // Ensure default role when opening Safety Queue from landing/footer is Trust & Safety Admin,
  // while letting reviewers explicitly switch to Analyst or Listener Reviewer to verify RBAC enforcement (NFR-SEC-01)
  const isRestrictedRole = currentRole === 'analyst' || currentRole === 'listener-reviewer';

  useEffect(() => {
    if (isRestrictedRole) {
      logUnauthorizedAccessAttempt('Trust & Safety Case Queue');
    }
  }, [isRestrictedRole, logUnauthorizedAccessAttempt]);

  const filteredCases = safetyCases.filter((c) => {
    if (severityFilter === 'all') return true;
    if (severityFilter === 'Resolved') return c.status === 'Resolved';
    return c.severity === severityFilter && c.status !== 'Resolved';
  });

  const activeCase =
    safetyCases.find((c) => c.id === selectedCaseId) || filteredCases[0] || safetyCases[0];

  const handleSelectCase = (caseId: string) => {
    setSelectedCaseId(caseId);
    setActionNotice('');
    setRationaleError('');
    logEvidenceAccess(caseId);
  };

  const handleCaseAction = (type: 'assign' | 'escalate' | 'suspend' | 'resolve') => {
    if (!activeCase) return;
    if ((type === 'suspend' || type === 'resolve') && !rationale.trim()) {
      setRationaleError(
        'Action rationale is required before suspending an account or resolving a case (audit policy).'
      );
      return;
    }
    setRationaleError('');
    const reasonText = rationale.trim() || 'Routine Trust & Safety triage step';

    if (type === 'assign') {
      updateSafetyCase(
        activeCase.id,
        { assignedTo: 'You', status: activeCase.status === 'Open' ? 'Investigating' : activeCase.status },
        'Case assigned to reviewer',
        reasonText
      );
      setActionNotice('Assigned to you (Audit event recorded).');
    } else if (type === 'escalate') {
      updateSafetyCase(
        activeCase.id,
        { severity: 'High', status: 'Investigating' },
        'Case escalated to High severity',
        reasonText
      );
      setActionNotice('Case escalated to High severity (Audit event recorded).');
    } else if (type === 'suspend') {
      const matchedAccount = accountsDirectory.find(
        (acc) => acc.pseudonym === activeCase.reportedPseudonym
      );
      if (matchedAccount) {
        updateAccountStatus(matchedAccount.id, 'Suspended', reasonText);
      }
      updateSafetyCase(
        activeCase.id,
        { status: 'Investigating', resolutionNote: `Account suspended: ${reasonText}` },
        `Participant ${activeCase.reportedPseudonym} suspended`,
        reasonText
      );
      setActionNotice('Account suspended & logged to immutable audit trail.');
      setRationale('');
    } else if (type === 'resolve') {
      updateSafetyCase(
        activeCase.id,
        { status: 'Resolved', resolutionNote: reasonText },
        'Case resolved & archived',
        reasonText
      );
      setActionNotice('Case resolved & archived (Audit event recorded).');
      setRationale('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <LayoutHeader variant="admin" />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
        {isRestrictedRole ? (
          /* Least-Privilege RBAC Enforcement Screen (NFR-SEC-01, Section 10) */
          <section className="max-w-xl mx-auto my-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 flex flex-col items-center text-center gap-4">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-light-error-container text-light-on-error-container">
              <Lock className="w-7 h-7" aria-hidden="true" />
            </span>
            <h1 className="font-headline text-headline-md text-light-primary">
              Access restricted by least-privilege RBAC
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Your current staff role (<strong className="text-light-on-surface">{currentRole}</strong>) does not have permission to inspect Trust &amp; Safety case queues or session evidence. This denial has been recorded in the immutable audit log.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('admin-operations')}
                className="px-5 py-2.5 rounded-full border border-light-outline-variant font-label text-label-lg text-light-primary"
              >
                Open Operations metrics
              </button>
              <button
                type="button"
                onClick={() => setCurrentRole('trust-safety-admin')}
                className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
              >
                Switch to Trust &amp; Safety Admin
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-headline text-headline-lg text-light-primary">
                  Trust &amp; Safety case queue
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Restricted access · Every evidence view and account action is recorded in the immutable audit log.
                </p>
              </div>

              <div
                className="flex flex-wrap gap-1.5 p-1 bg-light-surface-container rounded-lg"
                role="group"
                aria-label="Filter cases by severity"
              >
                {[
                  { id: 'all', label: `All (${safetyCases.length})` },
                  { id: 'High', label: 'High severity' },
                  { id: 'Medium', label: 'Medium' },
                  { id: 'Resolved', label: 'Resolved' },
                ].map((tab) => {
                  const active = severityFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setSeverityFilter(tab.id as 'all' | 'High' | 'Medium' | 'Resolved')
                      }
                      className={`px-3.5 py-1.5 rounded-md font-label text-label-md transition-colors whitespace-nowrap ${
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
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Case List */}
              <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg divide-y divide-light-outline-variant">
                {filteredCases.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="font-title text-title-md text-light-on-surface">
                      No cases match this filter
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                      Switch to &ldquo;All&rdquo; to inspect open or resolved Trust &amp; Safety cases.
                    </p>
                  </div>
                ) : (
                  filteredCases.map((item) => {
                    const isSelected = activeCase?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectCase(item.id)}
                        className={`w-full text-left p-5 hover:bg-light-surface-container-low flex items-start justify-between gap-4 transition-colors ${
                          isSelected ? 'bg-light-surface-container-low' : ''
                        }`}
                      >
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-label-md">
                            <span className="font-mono text-mono-md text-light-primary tabular-nums">
                              #{item.id}
                            </span>
                            <span aria-hidden="true" className="text-light-outline-variant">
                              ·
                            </span>
                            <span
                              className={`font-label text-label-md ${
                                item.severity === 'High'
                                  ? 'text-light-error'
                                  : 'text-warning'
                              }`}
                            >
                              {item.severity} severity
                            </span>
                            <span aria-hidden="true" className="text-light-outline-variant">
                              ·
                            </span>
                            <span className="font-label text-label-md text-light-on-surface-variant">
                              {item.status}
                            </span>
                            {item.duplicateCount > 1 && (
                              <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                                ({item.duplicateCount} linked reports)
                              </span>
                            )}
                          </div>
                          <p className="font-title text-title-md text-light-on-surface">
                            {item.category}
                          </p>
                          <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                            Session #{item.sessionId} · Reported {item.reportedAt} · {item.assignedTo}
                          </p>
                        </div>
                        <ChevronRight
                          className="w-5 h-5 text-light-on-surface-variant shrink-0 mt-1"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })
                )}
              </section>

              {/* Case Inspector */}
              {activeCase && (
                <aside className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                    <h2 className="font-headline text-headline-sm text-light-primary tabular-nums">
                      Case #{activeCase.id}
                    </h2>
                    <span
                      className={`px-3 py-0.5 rounded-full font-label text-label-md ${
                        activeCase.severity === 'High'
                          ? 'bg-light-error-container text-light-on-error-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {activeCase.severity} · {activeCase.status}
                    </span>
                  </header>

                  <div className="flex flex-col gap-1">
                    <p className="font-title text-title-md text-light-on-surface">
                      {activeCase.category}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                      Reported {activeCase.reportedAt} · Assigned: {activeCase.assignedTo} ·{' '}
                      {activeCase.slaTarget}
                    </p>
                  </div>

                  <div className="bg-light-surface-container-low rounded-md p-4 border border-light-outline-variant flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-light-primary" aria-hidden="true" />
                      <p className="font-label text-label-md text-light-on-surface">
                        Permitted case evidence (Access logged)
                      </p>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Reported participant:{' '}
                      <span className="font-mono text-mono-md text-light-on-surface">
                        {activeCase.reportedPseudonym}
                      </span>{' '}
                      · Reporter:{' '}
                      <span className="font-mono text-mono-md text-light-on-surface">
                        {activeCase.reporterPseudonym}
                      </span>
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant whitespace-pre-line">
                      {activeCase.details}
                    </p>
                    {activeCase.resolutionNote && (
                      <p className="pt-2 border-t border-light-outline-variant font-label text-label-md text-light-secondary">
                        Resolution record: {activeCase.resolutionNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="caseReason"
                      className="font-label text-label-md text-light-on-surface"
                    >
                      Action rationale (required for audit log)
                    </label>
                    <textarea
                      id="caseReason"
                      rows={2}
                      value={rationale}
                      onChange={(e) => {
                        setRationale(e.target.value);
                        if (rationaleError) setRationaleError('');
                      }}
                      placeholder="Record triage decision, suspension reason, or resolution summary..."
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md p-2.5 focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/20"
                    />
                  </div>

                  {rationaleError && (
                    <p role="alert" className="font-label text-label-md text-light-error">
                      {rationaleError}
                    </p>
                  )}
                  {actionNotice && (
                    <p className="font-label text-label-md text-light-secondary">
                      {actionNotice}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCaseAction('assign')}
                        className="px-3.5 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container-low whitespace-nowrap"
                      >
                        Assign to me
                      </button>
                      {activeCase.severity !== 'High' && (
                        <button
                          type="button"
                          onClick={() => handleCaseAction('escalate')}
                          className="px-3.5 py-2 rounded-full border border-light-outline-variant font-label text-label-md text-warning hover:bg-warning-container whitespace-nowrap"
                        >
                          Escalate
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCaseAction('suspend')}
                        className="px-4 py-2 rounded-full bg-light-error text-light-on-error hover:opacity-90 font-label text-label-md whitespace-nowrap"
                      >
                        Suspend account
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCaseAction('resolve')}
                        className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md whitespace-nowrap"
                      >
                        Resolve case
                      </button>
                    </div>
                  </div>
                </aside>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
