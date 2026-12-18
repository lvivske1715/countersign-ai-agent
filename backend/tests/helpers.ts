import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app';
import type { UserRole } from '../src/constants/roles';
import { BookingResource, Contact, sequelize, User, Workspace } from '../src/models';
import { hashPassword } from '../src/services/password.service';

export const TEST_PASSWORD = 'correct-horse-battery';

export async function resetDatabase() {
  await sequelize.query('TRUNCATE workspaces, users RESTART IDENTITY CASCADE');
}

export async function createWorkspace(name = 'Test Workspace') {
  return Workspace.create({
    name,
    slug: `${name.toLowerCase().replace(/\W+/g, '-')}-${randomUUID().slice(0, 8)}`,
  });
}

const passwordHash = hashPassword(TEST_PASSWORD);

export async function createUser(workspace: Workspace, role: UserRole = 'operator') {
  return User.create({
    workspaceId: workspace.id,
    email: `${randomUUID().slice(0, 8)}@example.com`,
    name: `User ${role}`,
    role,
    passwordHash: await passwordHash,
  });
}

export async function signIn(user: User) {
  const agent = request.agent(app);

  await agent
    .post('/api/auth/login')
    .send({ email: user.email, password: TEST_PASSWORD })
    .expect(200);

  return agent;
}

/** Signs in and returns the raw session cookie, for requests against other apps. */
export async function sessionCookie(user: User) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: TEST_PASSWORD })
    .expect(200);
  const cookie = res.headers['set-cookie']?.[0];

  if (!cookie) {
    throw new Error('Login did not set a session cookie');
  }

  return cookie.split(';')[0]!;
}

export async function createContact(workspace: Workspace, name = 'Jane Client') {
  return Contact.create({
    workspaceId: workspace.id,
    name,
    email: `${name.toLowerCase().replace(/\W+/g, '.')}@example.com`,
  });
}

/** A calendar open every day, all day, in one-hour slots: no lead-time or weekday surprises. */
export async function createResource(
  workspace: Workspace,
  overrides: Partial<{
    weekdays: number[];
    opensAt: number;
    closesAt: number;
    slotMinutes: number;
  }> = {},
) {
  return BookingResource.create({
    workspaceId: workspace.id,
    name: 'Room A',
    weekdays: [1, 2, 3, 4, 5, 6, 7],
    opensAt: 0,
    closesAt: 24 * 60,
    slotMinutes: 60,
    ...overrides,
  });
}
