import { Op, type Transaction, type WhereOptions } from 'sequelize';
import { Contact } from '../models';
import { HttpError } from '../utils/HttpError';

export interface PublicContact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
}

export function toPublicContact(contact: Contact): PublicContact {
  return {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    company: contact.company,
    notes: contact.notes,
  };
}

function searchWhere(workspaceId: string, search?: string): WhereOptions<Contact> {
  if (!search) {
    return { workspaceId };
  }

  const pattern = `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

  return {
    workspaceId,
    [Op.or]: ['name', 'email', 'company', 'phone'].map((field) => ({
      [field]: { [Op.iLike]: pattern },
    })),
  };
}

export async function listContacts(workspaceId: string, search?: string, limit = 100) {
  const contacts = await Contact.findAll({
    where: searchWhere(workspaceId, search),
    order: [['name', 'ASC']],
    limit,
  });

  return contacts.map(toPublicContact);
}

/** Loads a contact of this workspace only; another workspace's id reads as "not found". */
export async function getContact(workspaceId: string, id: string, transaction?: Transaction) {
  const contact = await Contact.findOne({ where: { id, workspaceId }, transaction });

  if (!contact) {
    throw new HttpError(404, 'No contact with that id in this workspace', 'CONTACT_NOT_FOUND', {
      contactId: id,
    });
  }

  return contact;
}
