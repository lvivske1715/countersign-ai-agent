import { DateTime } from 'luxon';
import { z } from 'zod';
import { Contact } from '../models';
import { bookSlot, findOpenings, getResource } from '../services/booking.service';
import { getContact } from '../services/contact.service';
import { defineTool } from './types';

export const findOpenSlots = defineTool({
  name: 'find_open_slots',
  title: 'Find open slots',
  description:
    'List bookable openings (resource, start time and a readable label in the workspace timezone) for the next few days. Call it before book_slot and pass one of the returned startsAt values exactly.',
  category: 'calendar',
  kind: 'read',
  defaultRoles: ['admin', 'operator'],
  input: z.object({
    resourceId: z.uuid().optional().describe('Only openings for this resource'),
    date: z.iso
      .date()
      .optional()
      .describe('First day to search, YYYY-MM-DD in the workspace timezone. Defaults to today.'),
    days: z.number().int().min(1).max(14).default(3).describe('How many days to search, 1–14'),
  }),
  async example() {
    return { days: 2 };
  },
  async describe(ctx, { date, days }) {
    const from = date
      ? DateTime.fromISO(date, { zone: ctx.workspace.timezone }).toFormat('ccc d LLL')
      : 'today';

    return `Find open slots from ${from} for ${days} day${days === 1 ? '' : 's'}`;
  },
  async run(ctx, input) {
    return findOpenings(ctx.workspace, { ...input, limit: 30 }, ctx.transaction);
  },
});

export const bookSlotTool = defineTool({
  name: 'book_slot',
  title: 'Book a slot',
  description:
    'Book one opening from find_open_slots for a contact. Fails if the slot was taken in the meantime. Changes data, so a person must approve the call before it runs.',
  category: 'calendar',
  kind: 'write',
  defaultRoles: ['admin', 'operator'],
  input: z.object({
    resourceId: z.uuid().describe('Resource id from find_open_slots'),
    startsAt: z.iso
      .datetime({ offset: true })
      .describe('startsAt exactly as returned by find_open_slots'),
    contactId: z.uuid().describe('Who the booking is for'),
    note: z.string().trim().max(500).optional().describe('Reason for the visit or other context'),
  }),
  async example(ctx) {
    const [contact, { openings }] = await Promise.all([
      Contact.findOne({ where: { workspaceId: ctx.workspace.id }, order: [['name', 'ASC']] }),
      findOpenings(ctx.workspace, { days: 7, limit: 1 }),
    ]);
    const opening = openings[0];

    return {
      resourceId: opening?.resourceId ?? '',
      startsAt: opening?.startsAt ?? '',
      contactId: contact?.id ?? '',
      note: 'Booked by the agent',
    };
  },
  async describe(ctx, { resourceId, startsAt, contactId }) {
    const [resource, contact] = await Promise.all([
      getResource(ctx.workspace.id, resourceId),
      getContact(ctx.workspace.id, contactId),
    ]);
    const when = DateTime.fromISO(startsAt, { setZone: true })
      .setZone(ctx.workspace.timezone)
      .toFormat('ccc d LLL, HH:mm');

    return `Book ${resource.name} on ${when} for ${contact.name}`;
  },
  async run(ctx, input) {
    const booking = await bookSlot(
      ctx.workspace,
      {
        workspaceId: ctx.workspace.id,
        userId: ctx.user.id,
        source: 'agent',
        transaction: ctx.transaction,
      },
      input,
    );

    return { booking };
  },
});
