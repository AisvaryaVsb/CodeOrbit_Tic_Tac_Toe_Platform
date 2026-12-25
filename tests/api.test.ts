import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/src/app.js';
import { resetMemoryStore } from '../server/src/services/repository.js';

const app = createApp();

describe('XO Intelligence REST API (Supertest)', () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  it('handles registration, duplicate checks, login, and JWT protection', async () => {
    // Unauthenticated access should fail with 401
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    // Register user
    const reg = await request(app).post('/api/auth/register').send({
      username: 'tester_xo',
      email: 'tester@xo.dev',
      password: 'password123',
      displayName: 'Tester XO',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);
    expect(reg.body.data.token).toBeTypeOf('string');
    expect(reg.body.data.user.passwordHash).toBeUndefined();

    // Duplicate email rejected
    const dup = await request(app).post('/api/auth/register').send({
      username: 'tester_xo_2',
      email: 'tester@xo.dev',
      password: 'password123',
    });
    expect(dup.status).toBe(409);

    // Login works
    const login = await request(app).post('/api/auth/login').send({
      identifier: 'tester@xo.dev',
      password: 'password123',
    });
    expect(login.status).toBe(200);
    const token = login.body.data.token as string;

    // Authenticated /me succeeds
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.username).toBe('tester_xo');
  });

  it('creates games, validates moves, executes AI turns, supports undo, and computes analytics', async () => {
    const guest = await request(app).post('/api/auth/guest').send({ displayName: 'GuestOne' });
    expect(guest.status).toBe(201);
    const token = guest.body.data.token as string;

    // Create Human vs AI game (Human = X, AI = O, Hard)
    const created = await request(app)
      .post('/api/games')
      .set('Authorization', `Bearer ${token}`)
      .send({ mode: 'human-vs-ai', difficulty: 'hard', humanSymbol: 'X' });
    expect(created.status).toBe(201);
    const gameId = created.body.data.game.id as string;

    // Submit valid move at center (4)
    const move1 = await request(app)
      .post(`/api/games/${gameId}/move`)
      .set('Authorization', `Bearer ${token}`)
      .send({ index: 4, durationMs: 1200 });
    expect(move1.status).toBe(200);
    expect(move1.body.data.game.moves.length).toBe(2); // Human + AI reply
    expect(move1.body.data.aiDecision).toBeDefined();

    // Duplicate move on occupied cell 4 must be rejected
    const dupMove = await request(app)
      .post(`/api/games/${gameId}/move`)
      .set('Authorization', `Bearer ${token}`)
      .send({ index: 4 });
    expect(dupMove.status).toBe(400);

    // Undo reverses both AI and Human moves cleanly
    const undo = await request(app)
      .post(`/api/games/${gameId}/undo`)
      .set('Authorization', `Bearer ${token}`);
    expect(undo.status).toBe(200);
    expect(undo.body.data.game.moves.length).toBe(0);

    // Finish a Human vs Human game to verify history & analytics
    const hvh = await request(app)
      .post('/api/games')
      .set('Authorization', `Bearer ${token}`)
      .send({ mode: 'human-vs-human', humanSymbol: 'X', opponentName: 'Alex' });
    const hvhId = hvh.body.data.game.id as string;

    for (const idx of [0, 3, 1, 4, 2]) {
      await request(app)
        .post(`/api/games/${hvhId}/move`)
        .set('Authorization', `Bearer ${token}`)
        .send({ index: idx, durationMs: 4000 });
    }

    // Attempt move after game completion should fail
    const afterWin = await request(app)
      .post(`/api/games/${hvhId}/move`)
      .set('Authorization', `Bearer ${token}`)
      .send({ index: 8 });
    expect(afterWin.status).toBe(400);

    // Verify analytics and achievements updated from real game
    const analytics = await request(app)
      .get('/api/analytics')
      .set('Authorization', `Bearer ${token}`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.summary.totalGames).toBe(1);
    expect(analytics.body.data.summary.totalWins).toBe(1);
    expect(analytics.body.data.summary.winRate).toBe(100);

    const achievements = await request(app)
      .get('/api/achievements')
      .set('Authorization', `Bearer ${token}`);
    expect(achievements.status).toBe(200);
    const firstWin = achievements.body.data.achievements.find(
      (a: { type: string }) => a.type === 'FIRST_VICTORY',
    );
    expect(firstWin.unlocked).toBe(true);
  });

  it('evaluates AI Decision Explorer and Challenge Mode endpoints accurately', async () => {
    const analyze = await request(app)
      .post('/api/ai/analyze')
      .send({
        board: ['X', 'X', null, 'O', 'O', null, null, null, null],
        playerToMove: 'X',
        includeTree: true,
      });
    expect(analyze.status).toBe(200);
    expect(analyze.body.data.analysis.move).toBe(2);
    expect(analyze.body.data.analysis.decisionTree).toBeDefined();

    const attempt = await request(app)
      .post('/api/challenges/challenge-1/attempt')
      .send({ selectedMove: 2 });
    expect(attempt.status).toBe(200);
    expect(attempt.body.data.solved).toBe(true);

    const wrongAttempt = await request(app)
      .post('/api/challenges/challenge-1/attempt')
      .send({ selectedMove: 6 });
    expect(wrongAttempt.status).toBe(200);
    expect(wrongAttempt.body.data.solved).toBe(false);
  });
});
