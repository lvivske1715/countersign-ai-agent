export type TaskStatus = 'open' | 'done';
export type TaskPriority = 'low' | 'normal' | 'high';
export type RecordSource = 'manual' | 'agent';

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  dueDate: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  source: RecordSource;
  contact: { id: string; name: string } | null;
  createdAt: string;
}

export interface BookingResource {
  id: string;
  name: string;
  description: string;
  slotMinutes: number;
}

export interface Booking {
  id: string;
  startsAt: string;
  endsAt: string;
  label: string;
  note: string;
  status: 'confirmed' | 'cancelled';
  source: RecordSource;
  resource: { id: string; name: string };
  contact: { id: string; name: string; email: string };
}

export interface Opening {
  resourceId: string;
  resourceName: string;
  startsAt: string;
  endsAt: string;
  label: string;
}

export interface Email {
  id: string;
  toName: string;
  toEmail: string;
  subject: string;
  body: string;
  sentAt: string;
  source: RecordSource;
  contactId: string | null;
}

export interface ContactsResponse {
  contacts: Contact[];
}

export interface TasksResponse {
  tasks: Task[];
}

export interface BookingsResponse {
  timezone: string;
  resources: BookingResource[];
  bookings: Booking[];
}

export interface OpeningsResponse {
  timezone: string;
  from: string;
  days: number;
  resources: BookingResource[];
  openings: Opening[];
  truncated: boolean;
}

export interface OpeningsParams {
  resourceId?: string;
  date?: string;
  days?: number;
}

export interface EmailsResponse {
  emails: Email[];
}
