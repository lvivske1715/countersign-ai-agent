import type { RecordSource, TaskPriority, TaskStatus } from '../constants/crm';
import { Contact, Task } from '../models';
import type { RecordActor } from '../types/actor';
import { getContact } from './contact.service';

export interface PublicTask {
  id: string;
  title: string;
  notes: string;
  dueDate: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  source: RecordSource;
  contact: { id: string; name: string } | null;
  createdAt: Date;
}

export function toPublicTask(task: Task): PublicTask {
  return {
    id: task.id,
    title: task.title,
    notes: task.notes,
    dueDate: task.dueDate ?? null,
    priority: task.priority,
    status: task.status,
    source: task.source,
    contact: task.contact ? { id: task.contact.id, name: task.contact.name } : null,
    createdAt: task.createdAt,
  };
}

interface ListTasksOptions {
  status?: TaskStatus;
  contactId?: string;
  limit?: number;
}

export async function listTasks(workspaceId: string, options: ListTasksOptions = {}) {
  const tasks = await Task.findAll({
    where: {
      workspaceId,
      ...(options.status && { status: options.status }),
      ...(options.contactId && { contactId: options.contactId }),
    },
    include: [{ model: Contact, as: 'contact', attributes: ['id', 'name'] }],
    order: [
      ['status', 'ASC'],
      [Task.sequelize!.literal('"Task"."due_date" IS NULL'), 'ASC'],
      ['dueDate', 'ASC'],
      ['createdAt', 'DESC'],
    ],
    limit: options.limit ?? 200,
  });

  return tasks.map(toPublicTask);
}

export interface CreateTaskInput {
  title: string;
  notes?: string;
  dueDate?: string;
  priority?: TaskPriority;
  contactId?: string;
}

export async function createTask(actor: RecordActor, input: CreateTaskInput) {
  const contact = input.contactId
    ? await getContact(actor.workspaceId, input.contactId, actor.transaction)
    : null;

  const task = await Task.create(
    {
      workspaceId: actor.workspaceId,
      contactId: contact?.id ?? null,
      createdById: actor.userId,
      title: input.title,
      notes: input.notes ?? '',
      dueDate: input.dueDate ?? null,
      priority: input.priority ?? 'normal',
      source: actor.source,
    },
    { transaction: actor.transaction },
  );

  task.contact = contact;

  return toPublicTask(task);
}
