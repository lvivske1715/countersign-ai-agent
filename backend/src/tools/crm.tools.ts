import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../constants/crm';
import { Contact } from '../models';
import { getContact, listContacts } from '../services/contact.service';
import { createTask, listTasks } from '../services/task.service';
import { defineTool, type ToolContext } from './types';

const firstContact = (ctx: ToolContext) =>
  Contact.findOne({ where: { workspaceId: ctx.workspace.id }, order: [['name', 'ASC']] });

export const searchContacts = defineTool({
  name: 'search_contacts',
  title: 'Search contacts',
  description:
    'Find people in the CRM by name, email, company or phone. Returns up to 10 contacts with their ids. Use it to get a contactId before booking, emailing or creating a task.',
  category: 'crm',
  kind: 'read',
  defaultRoles: ['admin', 'operator'],
  input: z.object({
    query: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .describe('Part of a name, email address, company or phone number'),
  }),
  async example(ctx) {
    const contact = await firstContact(ctx);

    return { query: contact?.name.split(' ').at(-1) ?? 'smith' };
  },
  async describe(_ctx, { query }) {
    return `Search contacts for “${query}”`;
  },
  async run(ctx, { query }) {
    return { contacts: await listContacts(ctx.workspace.id, query, 10) };
  },
});

export const listTasksTool = defineTool({
  name: 'list_tasks',
  title: 'List tasks',
  description:
    'List CRM tasks, optionally only open or done ones, or only those linked to one contact. Returns up to 25 tasks, soonest due first.',
  category: 'crm',
  kind: 'read',
  defaultRoles: ['admin', 'operator'],
  input: z.object({
    status: z.enum(TASK_STATUSES).optional().describe('Only tasks with this status'),
    contactId: z.uuid().optional().describe('Only tasks linked to this contact'),
  }),
  async example() {
    return { status: 'open' as const };
  },
  async describe(ctx, { status, contactId }) {
    const contact = contactId ? await getContact(ctx.workspace.id, contactId) : null;

    return `List ${status ?? 'all'} tasks${contact ? ` for ${contact.name}` : ''}`;
  },
  async run(ctx, input) {
    return { tasks: await listTasks(ctx.workspace.id, { ...input, limit: 25 }) };
  },
});

export const createTaskTool = defineTool({
  name: 'create_task',
  title: 'Create task',
  description:
    'Create a follow-up task in the CRM, optionally linked to a contact and with a due date. Changes data, so a person must approve the call before it runs.',
  category: 'crm',
  kind: 'write',
  defaultRoles: ['admin', 'operator'],
  input: z.object({
    title: z.string().trim().min(3).max(160).describe('Short imperative title, e.g. "Call back"'),
    notes: z.string().trim().max(2000).optional().describe('Context for whoever picks it up'),
    dueDate: z.iso.date().optional().describe('Due date, YYYY-MM-DD in the workspace timezone'),
    priority: z.enum(TASK_PRIORITIES).optional().describe('Defaults to normal'),
    contactId: z.uuid().optional().describe('The contact this task is about'),
  }),
  async example(ctx) {
    const contact = await firstContact(ctx);

    return {
      title: `Follow up with ${contact?.name ?? 'the client'}`,
      priority: 'high' as const,
      ...(contact && { contactId: contact.id }),
    };
  },
  async describe(ctx, { title, dueDate, priority, contactId }) {
    const contact = contactId ? await getContact(ctx.workspace.id, contactId) : null;

    return [
      `Create task “${title}”`,
      contact && ` for ${contact.name}`,
      dueDate && `, due ${dueDate}`,
      priority === 'high' && ' (high priority)',
    ]
      .filter(Boolean)
      .join('');
  },
  async run(ctx, input) {
    const task = await createTask(
      {
        workspaceId: ctx.workspace.id,
        userId: ctx.user.id,
        source: 'agent',
        transaction: ctx.transaction,
      },
      input,
    );

    return { task };
  },
});
