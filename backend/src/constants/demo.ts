import type { UserRole } from './roles';

interface DemoUser {
  email: string;
  name: string;
  role: UserRole;
}

interface DemoWorkspace {
  name: string;
  slug: string;
  description: string;
  timezone: string;
  users: DemoUser[];
}

export const DEMO_WORKSPACES: DemoWorkspace[] = [
  {
    name: 'Lumen Dental Studio',
    slug: 'lumen-dental',
    description: 'A two-chair dental clinic: patient bookings, recalls and follow-up emails.',
    timezone: 'Europe/London',
    users: [
      { email: 'sofia.marsh@lumendental.demo', name: 'Dr. Sofia Marsh', role: 'admin' },
      { email: 'ethan.cole@lumendental.demo', name: 'Ethan Cole', role: 'operator' },
      { email: 'priya.nair@lumendental.demo', name: 'Priya Nair', role: 'viewer' },
    ],
  },
  {
    name: 'Atlas Property Group',
    slug: 'atlas-property',
    description: 'A real-estate brokerage: lead follow-ups, viewings and CRM tasks.',
    timezone: 'America/New_York',
    users: [
      { email: 'daniel.reyes@atlasproperty.demo', name: 'Daniel Reyes', role: 'admin' },
      { email: 'hannah.brooks@atlasproperty.demo', name: 'Hannah Brooks', role: 'operator' },
      { email: 'marcus.webb@atlasproperty.demo', name: 'Marcus Webb', role: 'viewer' },
    ],
  },
];
