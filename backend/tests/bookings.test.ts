import { DateTime } from 'luxon';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { Booking, sequelize, type User, type Workspace } from '../src/models';
import { bookSlot, findOpenings } from '../src/services/booking.service';
import { executeTool } from '../src/services/tool.service';
import { HttpError } from '../src/utils/HttpError';
import {
  createContact,
  createResource,
  createUser,
  createWorkspace,
  resetDatabase,
  signIn,
} from './helpers';

beforeEach(resetDatabase);
afterAll(() => sequelize.close());

const ZONE = 'America/New_York';

/** A Monday at least a week away, as YYYY-MM-DD in the workspace timezone. */
function nextMonday() {
  const today = DateTime.now().setZone(ZONE).startOf('day');

  return today.plus({ days: 7 + ((8 - today.weekday) % 7) }).toISODate()!;
}

const at = (date: string, time: string) => DateTime.fromISO(`${date}T${time}`, { zone: ZONE });

let workspace: Workspace;
let user: User;

beforeEach(async () => {
  workspace = await createWorkspace();
  await workspace.update({ timezone: ZONE });
  user = await createUser(workspace, 'admin');
});

const actor = () => ({ workspaceId: workspace.id, userId: user.id, source: 'agent' as const });

describe('openings', () => {
  it('follows weekly hours in the workspace timezone', async () => {
    const monday = nextMonday();
    const resource = await createResource(workspace, {
      weekdays: [1, 2, 3, 4, 5],
      opensAt: 9 * 60,
      closesAt: 11 * 60,
      slotMinutes: 60,
    });

    const result = await findOpenings(workspace, { date: monday, days: 7 });

    expect(result.timezone).toBe(ZONE);
    expect(result.openings).toHaveLength(10); // five weekdays, two openings each
    expect(result.openings[0]).toMatchObject({
      resourceId: resource.id,
      startsAt: at(monday, '09:00').toUTC().toISO(),
      label: at(monday, '09:00').toFormat('ccc d LLL, HH:mm'),
    });
    expect(result.openings.map((o) => o.label.slice(-5))).not.toContain('11:00');
  });

  it('never offers past times', async () => {
    await createResource(workspace);

    const { openings } = await findOpenings(workspace, { days: 1, limit: 100 });

    expect(openings.every((o) => new Date(o.startsAt) > new Date())).toBe(true);
  });
});

describe('booking a slot', () => {
  it('books an opening, which then disappears from the openings', async () => {
    const monday = nextMonday();
    const resource = await createResource(workspace);
    const contact = await createContact(workspace);
    const startsAt = at(monday, '10:00').toISO()!;

    const booking = await bookSlot(workspace, actor(), {
      resourceId: resource.id,
      contactId: contact.id,
      startsAt,
    });

    expect(booking).toMatchObject({ source: 'agent', contact: { id: contact.id } });
    const { openings } = await findOpenings(workspace, { date: monday, days: 1, limit: 100 });

    expect(openings.map((o) => o.startsAt)).not.toContain(at(monday, '10:00').toUTC().toISO());
    expect(openings).toHaveLength(23);
  });

  it('refuses times that are not openings', async () => {
    const monday = nextMonday();
    const resource = await createResource(workspace, {
      weekdays: [1, 2, 3, 4, 5],
      opensAt: 9 * 60,
      closesAt: 17 * 60,
      slotMinutes: 30,
    });
    const contact = await createContact(workspace);
    const book = (startsAt: string) =>
      bookSlot(workspace, actor(), { resourceId: resource.id, contactId: contact.id, startsAt });

    await expect(book(at(monday, '09:15').toISO()!)).rejects.toMatchObject({
      code: 'SLOT_UNAVAILABLE',
    });
    await expect(book(at(monday, '17:00').toISO()!)).rejects.toMatchObject({
      code: 'SLOT_UNAVAILABLE',
    });
    await expect(book(at(monday, '10:00').minus({ days: 1 }).toISO()!)).rejects.toThrow(
      /closed on Sundays/,
    );
    await expect(book(DateTime.now().minus({ days: 3 }).toISO()!)).rejects.toMatchObject({
      code: 'SLOT_UNAVAILABLE',
    });
  });

  it('lets exactly one of two simultaneous bookings for a slot win', async () => {
    const resource = await createResource(workspace);
    const startsAt = at(nextMonday(), '15:00').toISO()!;
    const [first, second] = [
      await createContact(workspace, 'A'),
      await createContact(workspace, 'B'),
    ];

    const results = await Promise.allSettled(
      [first, second].map((contact) =>
        sequelize.transaction((transaction) =>
          bookSlot(
            workspace,
            { ...actor(), transaction },
            { resourceId: resource.id, contactId: contact.id, startsAt },
          ),
        ),
      ),
    );

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;

    expect(rejected.reason).toBeInstanceOf(HttpError);
    expect(rejected.reason.code).toBe('SLOT_TAKEN');
    expect(await Booking.count()).toBe(1);
  });

  it('goes through book_slot only once approved', async () => {
    const resource = await createResource(workspace);
    const contact = await createContact(workspace, 'Sarah Kim');
    const input = {
      resourceId: resource.id,
      contactId: contact.id,
      startsAt: at(nextMonday(), '11:00').toISO(),
    };

    await expect(executeTool({ user, workspace }, 'book_slot', input)).rejects.toMatchObject({
      code: 'APPROVAL_REQUIRED',
      details: { summary: expect.stringMatching(/^Book Room A on .+ for Sarah Kim$/) },
    });

    await executeTool({ user, workspace }, 'book_slot', input, { approved: true });
    await expect(
      executeTool({ user, workspace }, 'book_slot', input, { approved: true }),
    ).rejects.toMatchObject({ code: 'SLOT_TAKEN' });
  });
});

describe('CRM read routes', () => {
  it('show viewers their own workspace’s data only', async () => {
    const viewer = await signIn(await createUser(workspace, 'viewer'));

    await createContact(workspace, 'Mine');
    await createContact(await createWorkspace('Other'), 'Theirs');

    const res = await viewer.get('/api/crm/contacts').expect(200);

    expect(res.body.contacts.map((c: { name: string }) => c.name)).toEqual(['Mine']);

    for (const path of ['tasks', 'bookings', 'bookings/openings', 'emails']) {
      await viewer.get(`/api/crm/${path}`).expect(200);
    }
  });

  it('requires a session', async () => {
    await request(app).get('/api/crm/tasks').expect(401);
  });
});
