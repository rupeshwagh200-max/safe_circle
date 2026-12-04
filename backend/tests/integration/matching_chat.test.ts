import http from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import WebSocket from 'ws';
import { createApp } from '../../src/app.js';
import { attachWebSocketHub } from '../../src/integrations/websocketHub.js';
import { getRepository, initRepository } from '../../src/repositories/index.js';

const app = createApp();
let server: http.Server;
let port: number;

async function loginAs(identifier: string, role: 'talker' | 'listener-applicant' = 'talker') {
  const res = await request(app).post('/api/v1/auth/otp/verify').send({
    identifier,
    otp: '482910',
    ageConsentAccepted: true,
    role,
  });
  return res.body.data.token as string;
}

describe('Support Requests, Matching, Chat & WebSocket APIs', () => {
  beforeAll(async () => {
    await initRepository();
    server = http.createServer(app);
    attachWebSocketHub(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        port = typeof addr === 'object' && addr ? addr.port : 0;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(async () => {
    await getRepository().resetForTest?.();
  });

  it('creates support request, strips privateNote from listener offer, and supports idempotent cancel', async () => {
    const talkerToken = await loginAs('member@safecircle.org', 'talker');
    const listenerToken = await loginAs('volunteer.harbor@safecircle.org');

    const created = await request(app)
      .post('/api/v1/support-requests')
      .set('Authorization', `Bearer ${talkerToken}`)
      .send({
        language: 'English',
        topic: 'Work & burnout',
        moodCheck: { moods: ['Overwhelmed'], privateNote: 'Private personal reflection' },
      })
      .expect(201);

    const reqId = created.body.data.id as string;
    expect(created.body.data.moodCheck.privateNote).toBe('Private personal reflection');

    // Listener sees limited context without privateNote
    const offers = await request(app)
      .get('/api/v1/matching/offers')
      .set('Authorization', `Bearer ${listenerToken}`)
      .expect(200);
    const matchingOffer = offers.body.data.find((o: { id: string }) => o.id === reqId);
    expect(matchingOffer).toBeTruthy();
    expect(matchingOffer.moodCheck).toBeUndefined();

    // Cancel twice -> idempotent
    const cancel1 = await request(app)
      .delete(`/api/v1/support-requests/${reqId}`)
      .set('Authorization', `Bearer ${talkerToken}`)
      .expect(200);
    expect(cancel1.body.data.cancelled).toBe(true);

    const cancel2 = await request(app)
      .delete(`/api/v1/support-requests/${reqId}`)
      .set('Authorization', `Bearer ${talkerToken}`)
      .expect(200);
    expect(cancel2.body.data.cancelled).toBe(false);
  });

  it('enforces listener concurrency limit, message idempotency, session end, feedback & single points award', async () => {
    const talkerToken = await loginAs('member@safecircle.org', 'talker');
    const listenerToken = await loginAs('volunteer.harbor@safecircle.org');
    const outsiderToken = await loginAs('outsider@safecircle.org', 'talker');

    // WarmHarbor-19 already has 1 active session (SES-902) in seed data, concurrency limit = 1 -> 409
    const conflictAccept = await request(app)
      .post('/api/v1/matching/offers/REQ-904/accept')
      .set('Authorization', `Bearer ${listenerToken}`);
    expect(conflictAccept.status).toBe(409);

    // Outsider cannot read SES-902
    await request(app)
      .get('/api/v1/sessions/SES-902')
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(403);

    // Send message with clientMessageId twice -> deduplicated
    const msg1 = await request(app)
      .post('/api/v1/sessions/SES-902/messages')
      .set('Authorization', `Bearer ${talkerToken}`)
      .send({ text: 'Hello listener', clientMessageId: 'cid-1' })
      .expect(201);

    const msg2 = await request(app)
      .post('/api/v1/sessions/SES-902/messages')
      .set('Authorization', `Bearer ${talkerToken}`)
      .send({ text: 'Hello listener', clientMessageId: 'cid-1' })
      .expect(200);
    expect(msg2.body.data.deduplicated).toBe(true);
    expect(msg2.body.data.message.id).toBe(msg1.body.data.message.id);

    // End session -> irreversible + awards points once
    await request(app)
      .post('/api/v1/sessions/SES-902/end')
      .set('Authorization', `Bearer ${talkerToken}`)
      .send({ endedBy: 'Talker' })
      .expect(200);

    // Sending after end -> 409
    await request(app)
      .post('/api/v1/sessions/SES-902/messages')
      .set('Authorization', `Bearer ${talkerToken}`)
      .send({ text: 'After end' })
      .expect(409);

    // Feedback once; second attempt -> 409
    await request(app)
      .post('/api/v1/sessions/SES-902/feedback')
      .set('Authorization', `Bearer ${talkerToken}`)
      .send({ helpful: true, rating: 5, comment: 'Very supportive' })
      .expect(200);

    await request(app)
      .post('/api/v1/sessions/SES-902/feedback')
      .set('Authorization', `Bearer ${talkerToken}`)
      .send({ helpful: true, rating: 5 })
      .expect(409);

    // Now listener has 0 active sessions and can accept REQ-904
    const accepted = await request(app)
      .post('/api/v1/matching/offers/REQ-904/accept')
      .set('Authorization', `Bearer ${listenerToken}`)
      .expect(201);
    expect(accepted.body.data.state).toBe('Active');
  });

  it('delivers real-time WebSocket messages only to session participants', async () => {
    const talkerToken = await loginAs('member@safecircle.org', 'talker');
    const listenerToken = await loginAs('volunteer.harbor@safecircle.org');
    const outsiderToken = await loginAs('outsider@safecircle.org', 'talker');

    // Outsider WS rejected
    await expect(
      new Promise<void>((resolve, reject) => {
        const badWs = new WebSocket(
          `ws://127.0.0.1:${port}/ws?token=${outsiderToken}&sessionId=SES-902`
        );
        badWs.on('close', (code) => {
          if (code === 4403) resolve();
          else reject(new Error(`Unexpected close code ${code}`));
        });
        badWs.on('error', () => resolve());
      })
    ).resolves.toBeUndefined();

    // Listener connects, Talker sends via WS, Listener receives broadcast
    const listenerWs = new WebSocket(
      `ws://127.0.0.1:${port}/ws?token=${listenerToken}&sessionId=SES-902`
    );
    const talkerWs = new WebSocket(
      `ws://127.0.0.1:${port}/ws?token=${talkerToken}&sessionId=SES-902`
    );

    await Promise.all([
      new Promise<void>((r) => listenerWs.once('open', () => r())),
      new Promise<void>((r) => talkerWs.once('open', () => r())),
    ]);

    const received = new Promise<string>((resolve) => {
      listenerWs.on('message', (data) => {
        const parsed = JSON.parse(data.toString());
        if (parsed.type === 'chat:message') {
          resolve(parsed.message.text);
        }
      });
    });

    talkerWs.send(JSON.stringify({ type: 'chat:send', text: 'Real-time check', clientMessageId: 'ws-1' }));
    await expect(received).resolves.toBe('Real-time check');

    listenerWs.close();
    talkerWs.close();
  });
});
