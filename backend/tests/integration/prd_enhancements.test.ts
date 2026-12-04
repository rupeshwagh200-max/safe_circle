import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { REQUEST_EXPIRY_MS } from '../../src/constants/domain.js';
import { runMaintenanceTick } from '../../src/jobs/backgroundWorker.js';
import { getRepository, initRepository } from '../../src/repositories/index.js';

const app = createApp();

describe('PRD v1.0 Security, Atomic Matching, Export, Roles & Background Jobs', () => {
  beforeAll(async () => {
    await initRepository();
  });

  beforeEach(async () => {
    await getRepository().resetForTest?.();
  });

  it('revokes JWT on logout (FR-AUTH-04) and supports single-use recovery token (FR-AUTH-05)', async () => {
    const verify = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'member@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
    });
    const token = verify.body.data.token as string;

    await request(app).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`).expect(200);
    await request(app).post('/api/v1/auth/logout').set('Authorization', `Bearer ${token}`).expect(200);
    await request(app).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`).expect(401);

    // Recovery flow
    const rec = await request(app)
      .post('/api/v1/auth/recovery')
      .send({ identifier: 'member@safecircle.org' })
      .expect(200);
    const recoveryToken = rec.body.data.previewRecoveryToken as string;
    expect(recoveryToken).toBeTruthy();

    await request(app)
      .post('/api/v1/auth/recovery/confirm')
      .send({ token: 'invalid-recovery-token-value' })
      .expect(401);

    const confirmed = await request(app)
      .post('/api/v1/auth/recovery/confirm')
      .send({ token: recoveryToken })
      .expect(200);
    expect(confirmed.body.data.token).toBeTruthy();

    // Replay rejected
    await request(app)
      .post('/api/v1/auth/recovery/confirm')
      .send({ token: recoveryToken })
      .expect(401);
  });

  it('atomically assigns only one listener on simultaneous accept attempts (FR-MATCH-02)', async () => {
    const harborAuth = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'volunteer.harbor@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
    });
    const riverAuth = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'volunteer.river@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
    });
    const harborTok = harborAuth.body.data.token as string;
    const riverTok = riverAuth.body.data.token as string;

    // End SES-902 so WarmHarbor-19 has 0 active sessions
    await request(app)
      .post('/api/v1/sessions/SES-902/end')
      .set('Authorization', `Bearer ${harborTok}`)
      .send({ endedBy: 'Listener' })
      .expect(200);

    const [res1, res2] = await Promise.all([
      request(app).post('/api/v1/matching/offers/REQ-904/accept').set('Authorization', `Bearer ${harborTok}`),
      request(app).post('/api/v1/matching/offers/REQ-904/accept').set('Authorization', `Bearer ${riverTok}`),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });

  it('provides user data export, enforces retention hold until safety case resolved, and restricts super-admin role changes', async () => {
    const memberAuth = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'member@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
    });
    const memberTok = memberAuth.body.data.token as string;

    const exported = await request(app)
      .get('/api/v1/users/me/export')
      .set('Authorization', `Bearer ${memberTok}`)
      .expect(200);
    expect(exported.body.data.account.pseudonym).toBe('QuietCedar-42');
    expect(Array.isArray(exported.body.data.sessions)).toBe(true);

    const delReq = await request(app)
      .post('/api/v1/users/me/privacy-requests')
      .set('Authorization', `Bearer ${memberTok}`)
      .send({ type: 'Deletion' })
      .expect(201);
    const delId = delReq.body.data.id as string;

    const opsAuth = await request(app)
      .post('/api/v1/auth/staff/mfa')
      .send({ role: 'operations-admin', mfaCode: '739201' });
    const opsTok = opsAuth.body.data.token as string;

    // Blocked while SC-4082 is Open
    await request(app)
      .patch(`/api/v1/admin/privacy-requests/${delId}`)
      .set('Authorization', `Bearer ${opsTok}`)
      .send({ status: 'Completed' })
      .expect(409);

    // Resolve SC-4082, then deletion can complete
    const tsAuth = await request(app)
      .post('/api/v1/auth/staff/mfa')
      .send({ role: 'trust-safety-admin', mfaCode: '739201' });
    const tsTok = tsAuth.body.data.token as string;
    await request(app)
      .patch('/api/v1/safety-cases/SC-4082')
      .set('Authorization', `Bearer ${tsTok}`)
      .send({ action: 'resolve', reason: 'Resolved for retention test' })
      .expect(200);

    const completedDel = await request(app)
      .patch(`/api/v1/admin/privacy-requests/${delId}`)
      .set('Authorization', `Bearer ${opsTok}`)
      .send({ status: 'Completed' })
      .expect(200);
    expect(completedDel.body.data.status).toBe('Completed');

    // Support admin denied safety queue & role grants
    const supAuth = await request(app)
      .post('/api/v1/auth/staff/mfa')
      .send({ role: 'support-admin', mfaCode: '739201' });
    const supTok = supAuth.body.data.token as string;
    await request(app).get('/api/v1/safety-cases').set('Authorization', `Bearer ${supTok}`).expect(403);
    await request(app)
      .patch('/api/v1/admin/accounts/USR-1001/role')
      .set('Authorization', `Bearer ${supTok}`)
      .send({ role: 'approved-listener', reason: 'Unauthorized attempt' })
      .expect(403);

    // Super admin can grant roles
    const superAuth = await request(app)
      .post('/api/v1/auth/staff/mfa')
      .send({ role: 'platform-super-admin', mfaCode: '739201' });
    const superTok = superAuth.body.data.token as string;
    const roleChanged = await request(app)
      .patch('/api/v1/admin/accounts/USR-1001/role')
      .set('Authorization', `Bearer ${superTok}`)
      .send({ role: 'listener-applicant', reason: 'Approved transfer' })
      .expect(200);
    expect(roleChanged.body.data.role).toBe('listener-applicant');
  });

  it('expires stale support requests in background maintenance tick', async () => {
    const memberAuth = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'member@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
    });
    const memberTok = memberAuth.body.data.token as string;

    const created = await request(app)
      .post('/api/v1/support-requests')
      .set('Authorization', `Bearer ${memberTok}`)
      .send({ language: 'English', topic: 'Loneliness' })
      .expect(201);

    const tick = await runMaintenanceTick(Date.now() + REQUEST_EXPIRY_MS + 1000);
    expect(tick.expiredRequests).toBeGreaterThanOrEqual(1);

    const updated = await getRepository().findSupportRequestById(created.body.data.id);
    expect(updated?.status).toBe('Expired');
  });
});
