import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { sequelize } from '../src/models';
import { createUser, createWorkspace, resetDatabase, signIn, TEST_PASSWORD } from './helpers';

beforeEach(resetDatabase);
afterAll(() => sequelize.close());

describe('auth', () => {
  it('signs in and returns the user, their workspace and their permissions', async () => {
    const workspace = await createWorkspace('Acme Dental');
    const user = await createUser(workspace, 'operator');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email.toUpperCase(), password: TEST_PASSWORD })
      .expect(200);

    expect(res.body.user).toMatchObject({ id: user.id, role: 'operator' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.workspace).toMatchObject({ id: workspace.id, name: 'Acme Dental' });
    expect(res.body.permissions).toContain('approvals:decide');
    expect(res.body.permissions).not.toContain('budget:manage');
    expect(res.headers['set-cookie']?.[0]).toMatch(/countersign_session=.+HttpOnly/);
  });

  it('rejects a wrong password and an unknown email with the same error', async () => {
    const user = await createUser(await createWorkspace());

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'nope-nope' })
      .expect(401);
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: TEST_PASSWORD })
      .expect(401);

    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('validates the login payload', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email' })
      .expect(400);

    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('rejects deactivated accounts', async () => {
    const user = await createUser(await createWorkspace());

    await user.update({ isActive: false });

    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: TEST_PASSWORD })
      .expect(403);
  });

  it('requires a session for /me and clears it on logout', async () => {
    await request(app).get('/api/auth/me').expect(401);

    const agent = await signIn(await createUser(await createWorkspace()));

    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('drops the session as soon as the user is deactivated', async () => {
    const user = await createUser(await createWorkspace());
    const agent = await signIn(user);

    await user.update({ isActive: false });

    await agent.get('/api/auth/me').expect(401);
  });

  it('rejects a token whose workspace no longer matches the user', async () => {
    const user = await createUser(await createWorkspace());
    const other = await createWorkspace('Other');
    const forged = jwt.sign({ sub: user.id, ws: other.id }, env.JWT_SECRET);

    await request(app)
      .get('/api/auth/me')
      .set('Cookie', `countersign_session=${forged}`)
      .expect(401);
  });
});
