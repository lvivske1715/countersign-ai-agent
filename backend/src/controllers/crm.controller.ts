import type { Request, Response } from 'express';
import { z } from 'zod';
import { TASK_STATUSES } from '../constants/crm';
import * as bookingService from '../services/booking.service';
import * as contactService from '../services/contact.service';
import * as emailService from '../services/email.service';
import * as taskService from '../services/task.service';
import { getRequestContext } from '../utils/requestContext';

const optionalText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((value) => value || undefined);

export const listContactsQuerySchema = z.object({ search: optionalText });

export const listTasksQuerySchema = z.object({ status: z.enum(TASK_STATUSES).optional() });

export const openingsQuerySchema = z.object({
  resourceId: z.uuid().optional(),
  date: z.iso.date().optional(),
  days: z.coerce.number().int().min(1).max(14).default(3),
});

export async function contacts(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);
  const { search } = listContactsQuerySchema.parse(req.query);

  res.json({ contacts: await contactService.listContacts(workspace.id, search) });
}

export async function tasks(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);

  res.json({
    tasks: await taskService.listTasks(workspace.id, listTasksQuerySchema.parse(req.query)),
  });
}

export async function bookings(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);
  const [resources, upcoming] = await Promise.all([
    bookingService.listResources(workspace.id),
    bookingService.listUpcomingBookings(workspace),
  ]);

  res.json({
    timezone: workspace.timezone,
    resources: resources.map(bookingService.toPublicResource),
    bookings: upcoming,
  });
}

export async function openings(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);

  res.json(
    await bookingService.findOpenings(workspace, {
      ...openingsQuerySchema.parse(req.query),
      limit: 200,
    }),
  );
}

export async function emails(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);

  res.json({ emails: await emailService.listEmails(workspace.id) });
}
