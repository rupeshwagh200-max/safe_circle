import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getRepository, initRepository } from '../../src/repositories/index.js';

const app = createApp();

async function staffToken(role: 'trust-safety-admin' | 'operations-admin' | 'listener-reviewer' | 'analyst') {
  const res = await request(app)
    .post('/api/v1/auth/staff/mfa')
    .send({ role, mfaCode: '739201' });
  return res.body.data.token as string;
}

describe('Safety Cases, RBAC, Audit & Admin Operations APIs', () => {
  beforeAll(async () => {
    await initRepository();
  });

  beforeEach(async () => {
    await getRepository().resetForTest?.();
  });

  it('deduplicates open safety reports and enforces T&S RBAC + rationale requirements', async () => {
    const memberAuth = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'member@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
      role: 'talker',
    });
    const memberToken = memberAuth.body.data.token as string;

    // Report same session + category as open SC-4082 -> deduplicated
    const dup = await request(app)
      .post('/api/v1/safety-cases')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        sessionId: 'SES-902',
        reportedPseudonym: 'WarmHarbor-19',
        category: 'Urgent safety concern',
        details: 'Follow-up context',
      })
      .expect(200);
    expect(dup.body.data.deduplicated).toBe(true);
    expect(dup.body.data.safetyCase.id).toBe('SC-4082');
    expect(dup.body.data.safetyCase.duplicateCount).toBe(2);

    // Analyst denied safety queue (403) + logged to audit trail
    const analystTok = await staffToken('analyst');
    await request(app)
      .get('/api/v1/safety-cases')
      .set('Authorization', `Bearer ${analystTok}`)
      .expect(403);

    // Trust & Safety Admin inspects SC-4082 -> logged; suspend without reason -> 400
    const tsTok = await staffToken('trust-safety-admin');
    await request(app)
      .get('/api/v1/safety-cases/SC-4082')
      .set('Authorization', `Bearer ${tsTok}`)
      .expect(200);

    await request(app)
      .patch('/api/v1/safety-cases/SC-4082')
      .set('Authorization', `Bearer ${tsTok}`)
      .send({ action: 'suspend', reason: '' })
      .expect(400);

    const resolved = await request(app)
      .patch('/api/v1/safety-cases/SC-4082')
      .set('Authorization', `Bearer ${tsTok}`)
      .send({ action: 'resolve', reason: 'Verified helpline shared and user safe.' })
      .expect(200);
    expect(resolved.body.data.status).toBe('Resolved');

    // Audit trail contains inspection, denied analyst attempt, and resolution
    const audits = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${tsTok}`)
      .expect(200);
    const actions = audits.body.data.map((a: { action: string }) => a.action);
    expect(actions.some((a: string) => a.includes('Denied unauthorized access attempt'))).toBe(true);
    expect(actions.some((a: string) => a.includes('Permitted case evidence inspected'))).toBe(true);
  });

  it('keeps analyst read-only, masks contactIdentifier in admin accounts, and updates helplines/config', async () => {
    const analystTok = await staffToken('analyst');
    const opsTok = await staffToken('operations-admin');

    // Analyst can read aggregate metrics (no messages)
    const metrics = await request(app)
      .get('/api/v1/admin/metrics')
      .set('Authorization', `Bearer ${analystTok}`)
      .expect(200);
    expect(metrics.body.data.weeklyHelpfulSessions).toBeTypeOf('number');

    // Analyst cannot mutate config
    await request(app)
      .patch('/api/v1/admin/config')
      .set('Authorization', `Bearer ${analystTok}`)
      .send({ listenerConcurrencyLimit: 2 })
      .expect(403);

    // Admin accounts omit contactIdentifier
    const accounts = await request(app)
      .get('/api/v1/admin/accounts')
      .set('Authorization', `Bearer ${opsTok}`)
      .expect(200);
    for (const acc of accounts.body.data) {
      expect(acc.contactIdentifier).toBeUndefined();
    }

    // Operations admin updates config & adds helpline
    const updatedCfg = await request(app)
      .patch('/api/v1/admin/config')
      .set('Authorization', `Bearer ${opsTok}`)
      .send({ listenerConcurrencyLimit: 2, incidentSimulationActive: true })
      .expect(200);
    expect(updatedCfg.body.data.listenerConcurrencyLimit).toBe(2);

    const hl = await request(app)
      .post('/api/v1/admin/helplines')
      .set('Authorization', `Bearer ${opsTok}`)
      .send({ name: 'iCall Psychosocial Helpline', number: '9152987821', source: 'TISS · Mon-Sat' })
      .expect(200);
    expect(hl.body.data.number).toBe('9152987821');
  });
});
