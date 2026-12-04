import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getRepository, initRepository } from '../../src/repositories/index.js';

const app = createApp();

describe('Listener Training, Quiz, Approval & Points APIs', () => {
  beforeAll(async () => {
    await initRepository();
  });

  beforeEach(async () => {
    await getRepository().resetForTest?.();
  });

  it('grades quiz server-side, submits for review, promotes on admin approval, and returns points', async () => {
    const auth = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'applicant@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
      role: 'listener-applicant',
    });
    const applicantToken = auth.body.data.token as string;

    // Wrong quiz answer -> Draft
    const failQuiz = await request(app)
      .post('/api/v1/listeners/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        languages: ['English'],
        availabilityWindow: 'Weekends',
        motivationSummary: 'Offering empathetic non-clinical peer support.',
        modulesCompleted: true,
        answers: { q1: 'correct', q2: 'wrong', q3: 'correct' },
      })
      .expect(200);
    expect(failQuiz.body.data.passed).toBe(false);
    expect(failQuiz.body.data.application.status).toBe('Draft');

    // Cannot toggle availability while still applicant
    await request(app)
      .patch('/api/v1/listeners/availability')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ online: true })
      .expect(403);

    // Pass 3/3 -> Pending
    const passQuiz = await request(app)
      .post('/api/v1/listeners/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        languages: ['English'],
        availabilityWindow: 'Weekends',
        motivationSummary: 'Offering empathetic non-clinical peer support.',
        modulesCompleted: true,
        answers: { q1: 'correct', q2: 'correct', q3: 'correct' },
      })
      .expect(200);
    expect(passQuiz.body.data.passed).toBe(true);
    expect(passQuiz.body.data.application.status).toBe('Pending');
    const appId = passQuiz.body.data.application.id as string;

    // Reviewer approves application -> user promoted to approved-listener
    const revAuth = await request(app)
      .post('/api/v1/auth/staff/mfa')
      .send({ role: 'listener-reviewer', mfaCode: '739201' })
      .expect(200);
    const revToken = revAuth.body.data.token as string;

    const reviewed = await request(app)
      .post(`/api/v1/admin/listener-applications/${appId}/review`)
      .set('Authorization', `Bearer ${revToken}`)
      .send({ decision: 'Approved', reason: 'Strong boundary alignment.' })
      .expect(200);
    expect(reviewed.body.data.status).toBe('Approved');

    // Now applicant's existing JWT syncs live role from repo and can toggle availability
    const avail = await request(app)
      .patch('/api/v1/listeners/availability')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ online: true })
      .expect(200);
    expect(avail.body.data.online).toBe(true);

    // Seeded approved listener points check
    const harborAuth = await request(app).post('/api/v1/auth/otp/verify').send({
      identifier: 'volunteer.harbor@safecircle.org',
      otp: '482910',
      ageConsentAccepted: true,
    });
    const harborToken = harborAuth.body.data.token as string;
    const pts = await request(app)
      .get('/api/v1/listeners/points')
      .set('Authorization', `Bearer ${harborToken}`)
      .expect(200);
    expect(pts.body.data.totalPoints).toBe(140);
  });
});
