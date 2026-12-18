import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app as mainApp } from '../src/app';
import { ROLE_PERMISSIONS } from '../src/constants/roles';
import { errorHandler } from '../src/middlewares/errorHandler';
import { requireAuth, requirePermission } from '../src/middlewares/auth';
import { sequelize } from '../src/models';
import { createUser, createWorkspace, resetDatabase, sessionCookie, signIn } from './helpers';

beforeEach(resetDatabase);
afterAll(() => sequelize.close());

/** A throwaway app that mounts the real middleware, so the guard is tested as routes use it. */
function guardedApp() {
  const guarded = express();

  guarded.use(cookieParser());
  guarded.post('/runs', requireAuth, requirePermission('runs:create'), (_req, res) => {
    res.status(201).json({ ok: true });
  });
  guarded.put('/budget', requireAuth, requirePermission('budget:manage'), (_req, res) => {
    res.json({ ok: true });
  });
  guarded.use(errorHandler);

  return guarded;
}

async function cookieFor(role: 'admin' | 'operator' | 'viewer') {
  return sessionCookie(await createUser(await createWorkspace(), role));
}

describe('permission matrix', () => {
  it('gives admins every permission and viewers read-only access', () => {
    expect(ROLE_PERMISSIONS.viewer).toEqual(['workspace:read', 'runs:read']);
    expect(ROLE_PERMISSIONS.operator).not.toContain('tools:manage');
    expect(ROLE_PERMISSIONS.admin).toEqual(
      expect.arrayContaining([...ROLE_PERMISSIONS.operator, 'tools:manage', 'budget:manage']),
    );
  });

  it('exposes the matrix to signed-in members', async () => {
    const agent = await signIn(await createUser(await createWorkspace(), 'viewer'));
    const res = await agent.get('/api/workspace/roles').expect(200);

    expect(res.body.roles.map((r: { role: string }) => r.role)).toEqual([
      'admin',
      'operator',
      'viewer',
    ]);
    expect(res.body.permissions).toHaveLength(ROLE_PERMISSIONS.admin.length);
  });
});

describe('requirePermission', () => {
  it.each([
    ['admin', 201, 200],
    ['operator', 201, 403],
    ['viewer', 403, 403],
  ] as const)('%s → runs:create %i, budget:manage %i', async (role, runs, budget) => {
    const cookie = await cookieFor(role);
    const app = guardedApp();

    await request(app).post('/runs').set('Cookie', cookie).expect(runs);
    const res = await request(app).put('/budget').set('Cookie', cookie).expect(budget);

    if (budget === 403) {
      expect(res.body).toMatchObject({
        code: 'FORBIDDEN',
        details: { permission: 'budget:manage' },
      });
    }
  });

  it('applies a role change on the very next request', async () => {
    const user = await createUser(await createWorkspace(), 'operator');
    const cookie = await sessionCookie(user);
    const app = guardedApp();

    await request(app).post('/runs').set('Cookie', cookie).expect(201);
    await user.update({ role: 'viewer' });
    await request(app).post('/runs').set('Cookie', cookie).expect(403);

    const me = await request(mainApp).get('/api/auth/me').set('Cookie', cookie).expect(200);

    expect(me.body.permissions).not.toContain('runs:create');
  });

  it('returns 401, not 403, without a session', async () => {
    await request(guardedApp()).post('/runs').expect(401);
  });
});

describe('workspace scope', () => {
  it('lists only members of the caller’s own workspace, admins first', async () => {
    const clinic = await createWorkspace('Clinic');
    const agency = await createWorkspace('Agency');
    const viewer = await createUser(clinic, 'viewer');
    const admin = await createUser(clinic, 'admin');
    const outsider = await createUser(agency, 'admin');

    const agent = await signIn(viewer);
    const res = await agent.get('/api/workspace/members').expect(200);
    const ids = res.body.members.map((m: { id: string }) => m.id);

    expect(ids).toEqual([admin.id, viewer.id]);
    expect(ids).not.toContain(outsider.id);
  });
});
