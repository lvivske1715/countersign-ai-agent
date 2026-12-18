import { DateTime } from 'luxon';
import type { Seeder } from '../config/umzug';
import { DEMO_CRM } from '../constants/demoCrm';
import { Booking, BookingResource, Contact, Email, Task, Workspace } from '../models';

/** The `openDay`-th day after today on which `resource` is open, in the workspace timezone. */
function openDay(resource: BookingResource, zone: string, n: number) {
  let day = DateTime.now().setZone(zone).startOf('day');
  let found = -1;

  while (found < n) {
    day = day.plus({ days: 1 });

    if (resource.weekdays.includes(day.weekday)) {
      found += 1;
    }
  }

  return day;
}

export const up: Seeder = async () => {
  for (const [slug, crm] of Object.entries(DEMO_CRM)) {
    const workspace = await Workspace.findOne({ where: { slug } });

    if (!workspace) {
      continue;
    }

    if ((await Contact.count({ where: { workspaceId: workspace.id } })) > 0) {
      console.log(`CRM already seeded: ${workspace.name}`);
      continue;
    }

    const zone = workspace.timezone;
    const today = DateTime.now().setZone(zone).startOf('day');

    const contacts = new Map<string, Contact>();

    for (const data of crm.contacts) {
      contacts.set(data.name, await Contact.create({ ...data, workspaceId: workspace.id }));
    }

    const contact = (name: string) => contacts.get(name)!;

    const resources = new Map<string, BookingResource>();

    for (const data of crm.resources) {
      resources.set(
        data.name,
        await BookingResource.create({ ...data, workspaceId: workspace.id }),
      );
    }

    for (const data of crm.bookings) {
      const resource = resources.get(data.resource)!;
      const minute = resource.opensAt + data.slot * resource.slotMinutes;
      const start = openDay(resource, zone, data.openDay).set({
        hour: Math.floor(minute / 60),
        minute: minute % 60,
      });

      await Booking.create({
        workspaceId: workspace.id,
        resourceId: resource.id,
        contactId: contact(data.contact).id,
        createdById: null,
        startsAt: start.toJSDate(),
        endsAt: start.plus({ minutes: resource.slotMinutes }).toJSDate(),
        note: data.note,
      });
    }

    for (const data of crm.tasks) {
      await Task.create({
        workspaceId: workspace.id,
        contactId: data.contact ? contact(data.contact).id : null,
        createdById: null,
        title: data.title,
        notes: data.notes ?? '',
        dueDate:
          data.dueInDays === undefined ? null : today.plus({ days: data.dueInDays }).toISODate(),
        priority: data.priority,
        status: data.status ?? 'open',
      });
    }

    for (const data of crm.emails) {
      const to = contact(data.contact);

      await Email.create({
        workspaceId: workspace.id,
        contactId: to.id,
        createdById: null,
        toName: to.name,
        toEmail: to.email,
        subject: data.subject,
        body: data.body,
        sentAt: DateTime.now().minus({ days: data.daysAgo, hours: 2 }).toJSDate(),
      });
    }

    console.log(
      `CRM ready: ${workspace.name} (${crm.contacts.length} contacts, ${crm.resources.length} calendars)`,
    );
  }
};

export const down: Seeder = async () => {
  const workspaces = await Workspace.findAll({ where: { slug: Object.keys(DEMO_CRM) } });
  const workspaceId = workspaces.map((ws) => ws.id);

  await Email.destroy({ where: { workspaceId } });
  await Task.destroy({ where: { workspaceId } });
  await Booking.destroy({ where: { workspaceId } });
  await BookingResource.destroy({ where: { workspaceId } });
  await Contact.destroy({ where: { workspaceId } });
};
