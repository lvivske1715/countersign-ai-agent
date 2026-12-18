import { z } from 'zod';
import { Contact } from '../models';
import { getContact } from '../services/contact.service';
import { sendEmail } from '../services/email.service';
import { defineTool } from './types';

export const sendEmailTool = defineTool({
  name: 'send_email',
  title: 'Send email',
  description:
    "Send an email to a contact's address on file. Write the full message: greeting, body and sign-off. Changes data, so a person must approve the call before it runs.",
  category: 'email',
  kind: 'write',
  // Emails reach customers, so by default only admins may let the agent send them.
  defaultRoles: ['admin'],
  input: z.object({
    contactId: z.uuid().describe('Recipient; the email goes to their address on file'),
    subject: z.string().trim().min(3).max(160),
    body: z.string().trim().min(10).max(5000).describe('Plain-text message body'),
  }),
  async example(ctx) {
    const contact = await Contact.findOne({
      where: { workspaceId: ctx.workspace.id },
      order: [['name', 'ASC']],
    });
    const firstName = contact?.name.split(' ')[0] ?? 'there';

    return {
      contactId: contact?.id ?? '',
      subject: 'Your appointment',
      body: `Hi ${firstName},\n\nThanks for getting in touch. We'll confirm your appointment shortly.\n\nBest,\n${ctx.workspace.name}`,
    };
  },
  async describe(ctx, { contactId, subject }) {
    const contact = await getContact(ctx.workspace.id, contactId);

    return `Email ${contact.name} <${contact.email}>: “${subject}”`;
  },
  async run(ctx, input) {
    const email = await sendEmail(
      {
        workspaceId: ctx.workspace.id,
        userId: ctx.user.id,
        source: 'agent',
        transaction: ctx.transaction,
      },
      input,
    );

    return { email };
  },
});
