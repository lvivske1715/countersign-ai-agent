import { DateTime } from 'luxon';
import { Op, type Transaction, UniqueConstraintError } from 'sequelize';
import { BOOKING_LEAD_MINUTES } from '../constants/crm';
import { Booking, BookingResource, Contact, type Workspace } from '../models';
import type { RecordActor } from '../types/actor';
import { HttpError } from '../utils/HttpError';
import { getContact } from './contact.service';

export interface PublicResource {
  id: string;
  name: string;
  description: string;
  slotMinutes: number;
}

export function toPublicResource(resource: BookingResource): PublicResource {
  return {
    id: resource.id,
    name: resource.name,
    description: resource.description,
    slotMinutes: resource.slotMinutes,
  };
}

export interface Opening {
  resourceId: string;
  resourceName: string;
  startsAt: string;
  endsAt: string;
  /** The start in the workspace timezone, for people and for the model. */
  label: string;
}

export interface PublicBooking {
  id: string;
  startsAt: Date;
  endsAt: Date;
  label: string;
  note: string;
  status: Booking['status'];
  source: Booking['source'];
  resource: { id: string; name: string };
  contact: { id: string; name: string; email: string };
}

const LABEL_FORMAT = 'ccc d LLL, HH:mm';

function label(date: Date | DateTime, zone: string) {
  const value = date instanceof Date ? DateTime.fromJSDate(date) : date;

  return value.setZone(zone).toFormat(LABEL_FORMAT);
}

export function toPublicBooking(booking: Booking, zone: string): PublicBooking {
  return {
    id: booking.id,
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    label: label(booking.startsAt, zone),
    note: booking.note,
    status: booking.status,
    source: booking.source,
    resource: { id: booking.resource!.id, name: booking.resource!.name },
    contact: {
      id: booking.contact!.id,
      name: booking.contact!.name,
      email: booking.contact!.email,
    },
  };
}

export async function listResources(workspaceId: string, transaction?: Transaction) {
  return BookingResource.findAll({ where: { workspaceId }, order: [['name', 'ASC']], transaction });
}

export async function getResource(workspaceId: string, id: string, transaction?: Transaction) {
  const resource = await BookingResource.findOne({ where: { id, workspaceId }, transaction });

  if (!resource) {
    throw new HttpError(404, 'No bookable resource with that id', 'RESOURCE_NOT_FOUND', {
      resourceId: id,
    });
  }

  return resource;
}

const earliestStart = (zone: string) =>
  DateTime.now().setZone(zone).plus({ minutes: BOOKING_LEAD_MINUTES });

/** Why `start` is not an opening of `resource`, or null when it is one. */
function slotProblem(resource: BookingResource, start: DateTime, zone: string) {
  const local = start.setZone(zone);
  const minute = local.hour * 60 + local.minute;

  if (!resource.weekdays.includes(local.weekday)) {
    return `${resource.name} is closed on ${local.toFormat('cccc')}s.`;
  }

  if (
    local.second !== 0 ||
    local.millisecond !== 0 ||
    minute < resource.opensAt ||
    minute + resource.slotMinutes > resource.closesAt ||
    (minute - resource.opensAt) % resource.slotMinutes !== 0
  ) {
    return `${label(local, zone)} is not one of the openings for ${resource.name}.`;
  }

  if (local < earliestStart(zone)) {
    return `${label(local, zone)} has already passed or starts too soon to book.`;
  }

  return null;
}

export interface FindOpeningsInput {
  resourceId?: string;
  /** First day to search, YYYY-MM-DD in the workspace timezone. Defaults to today. */
  date?: string;
  days?: number;
  limit?: number;
}

export async function findOpenings(
  workspace: Workspace,
  { resourceId, date, days = 3, limit = 40 }: FindOpeningsInput,
  transaction?: Transaction,
) {
  const zone = workspace.timezone;
  const resources = resourceId
    ? [await getResource(workspace.id, resourceId, transaction)]
    : await listResources(workspace.id, transaction);

  const firstDay = (date ? DateTime.fromISO(date, { zone }) : DateTime.now().setZone(zone)).startOf(
    'day',
  );
  const lastDay = firstDay.plus({ days });
  const notBefore = earliestStart(zone);

  const booked = await Booking.findAll({
    attributes: ['resourceId', 'startsAt'],
    where: {
      workspaceId: workspace.id,
      resourceId: resources.map((r) => r.id),
      status: 'confirmed',
      startsAt: { [Op.gte]: firstDay.toJSDate(), [Op.lt]: lastDay.toJSDate() },
    },
    transaction,
  });
  const taken = new Set(booked.map((b) => `${b.resourceId}|${b.startsAt.getTime()}`));

  const openings: Opening[] = [];

  for (let day = firstDay; day < lastDay; day = day.plus({ days: 1 })) {
    for (const resource of resources) {
      if (!resource.weekdays.includes(day.weekday)) {
        continue;
      }

      for (let m = resource.opensAt; m + resource.slotMinutes <= resource.closesAt;) {
        const start = day.set({ hour: Math.floor(m / 60), minute: m % 60 });

        m += resource.slotMinutes;

        if (start < notBefore || taken.has(`${resource.id}|${start.toMillis()}`)) {
          continue;
        }

        openings.push({
          resourceId: resource.id,
          resourceName: resource.name,
          startsAt: start.toUTC().toISO()!,
          endsAt: start.plus({ minutes: resource.slotMinutes }).toUTC().toISO()!,
          label: label(start, zone),
        });
      }
    }
  }

  openings.sort(
    (a, b) => a.startsAt.localeCompare(b.startsAt) || a.resourceName.localeCompare(b.resourceName),
  );

  return {
    timezone: zone,
    from: firstDay.toISODate()!,
    days,
    resources: resources.map(toPublicResource),
    openings: openings.slice(0, limit),
    truncated: openings.length > limit,
  };
}

export interface BookSlotInput {
  resourceId: string;
  startsAt: string;
  contactId: string;
  note?: string;
}

export async function bookSlot(workspace: Workspace, actor: RecordActor, input: BookSlotInput) {
  const { transaction } = actor;
  const zone = workspace.timezone;
  const resource = await getResource(workspace.id, input.resourceId, transaction);
  const contact = await getContact(workspace.id, input.contactId, transaction);
  const start = DateTime.fromISO(input.startsAt, { setZone: true });

  if (!start.isValid) {
    throw new HttpError(422, 'startsAt is not a valid date and time', 'SLOT_UNAVAILABLE');
  }

  const problem = slotProblem(resource, start, zone);

  if (problem) {
    throw new HttpError(422, problem, 'SLOT_UNAVAILABLE');
  }

  const takenMessage = `${resource.name} is already booked at ${label(start, zone)}.`;
  const existing = await Booking.count({
    where: { resourceId: resource.id, startsAt: start.toJSDate(), status: 'confirmed' },
    transaction,
  });

  if (existing > 0) {
    throw new HttpError(409, takenMessage, 'SLOT_TAKEN');
  }

  try {
    const booking = await Booking.create(
      {
        workspaceId: workspace.id,
        resourceId: resource.id,
        contactId: contact.id,
        createdById: actor.userId,
        startsAt: start.toJSDate(),
        endsAt: start.plus({ minutes: resource.slotMinutes }).toJSDate(),
        note: input.note ?? '',
        source: actor.source,
      },
      { transaction },
    );

    booking.resource = resource;
    booking.contact = contact;

    return toPublicBooking(booking, zone);
  } catch (error) {
    // Two runs raced for the same slot: the unique index let exactly one of them win.
    if (error instanceof UniqueConstraintError) {
      throw new HttpError(409, takenMessage, 'SLOT_TAKEN');
    }

    throw error;
  }
}

/** Confirmed bookings from the start of today (workspace time) onwards. */
export async function listUpcomingBookings(workspace: Workspace, days = 30) {
  const zone = workspace.timezone;
  const today = DateTime.now().setZone(zone).startOf('day');

  const bookings = await Booking.findAll({
    where: {
      workspaceId: workspace.id,
      status: 'confirmed',
      startsAt: { [Op.gte]: today.toJSDate(), [Op.lt]: today.plus({ days }).toJSDate() },
    },
    include: [
      { model: BookingResource, as: 'resource', attributes: ['id', 'name'] },
      { model: Contact, as: 'contact', attributes: ['id', 'name', 'email'] },
    ],
    order: [['startsAt', 'ASC']],
  });

  return bookings.map((booking) => toPublicBooking(booking, zone));
}
