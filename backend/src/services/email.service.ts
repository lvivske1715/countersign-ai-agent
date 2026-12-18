import type { RecordSource } from '../constants/crm';
import { Email } from '../models';
import type { RecordActor } from '../types/actor';
import { getContact } from './contact.service';

export interface PublicEmail {
  id: string;
  toName: string;
  toEmail: string;
  subject: string;
  body: string;
  sentAt: Date;
  source: RecordSource;
  contactId: string | null;
}

export function toPublicEmail(email: Email): PublicEmail {
  return {
    id: email.id,
    toName: email.toName,
    toEmail: email.toEmail,
    subject: email.subject,
    body: email.body,
    sentAt: email.sentAt,
    source: email.source,
    contactId: email.contactId ?? null,
  };
}

export async function listEmails(workspaceId: string, limit = 100) {
  const emails = await Email.findAll({
    where: { workspaceId },
    order: [['sentAt', 'DESC']],
    limit,
  });

  return emails.map(toPublicEmail);
}

export interface SendEmailInput {
  contactId: string;
  subject: string;
  body: string;
}

/** "Sends" by writing to the outbox. A real integration would hand off to an email provider here. */
export async function sendEmail(actor: RecordActor, input: SendEmailInput) {
  const contact = await getContact(actor.workspaceId, input.contactId, actor.transaction);

  const email = await Email.create(
    {
      workspaceId: actor.workspaceId,
      contactId: contact.id,
      createdById: actor.userId,
      toName: contact.name,
      toEmail: contact.email,
      subject: input.subject,
      body: input.body,
      sentAt: new Date(),
      source: actor.source,
    },
    { transaction: actor.transaction },
  );

  return toPublicEmail(email);
}
