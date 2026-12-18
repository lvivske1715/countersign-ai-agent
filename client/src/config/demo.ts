import type { UserRole } from '@/api/types';

export interface DemoAccount {
  email: string;
  name: string;
  role: UserRole;
}

export interface DemoWorkspace {
  name: string;
  description: string;
  accounts: DemoAccount[];
}

/** Mirrors backend/src/constants/demo.ts, so reviewers can sign in with one click. */
export const DEMO_WORKSPACES: DemoWorkspace[] = [
  {
    name: 'Lumen Dental Studio',
    description: 'Patient bookings, recalls and follow-up emails',
    accounts: [
      { email: 'sofia.marsh@lumendental.demo', name: 'Dr. Sofia Marsh', role: 'admin' },
      { email: 'ethan.cole@lumendental.demo', name: 'Ethan Cole', role: 'operator' },
      { email: 'priya.nair@lumendental.demo', name: 'Priya Nair', role: 'viewer' },
    ],
  },
  {
    name: 'Atlas Property Group',
    description: 'Lead follow-ups, viewings and CRM tasks',
    accounts: [
      { email: 'daniel.reyes@atlasproperty.demo', name: 'Daniel Reyes', role: 'admin' },
      { email: 'hannah.brooks@atlasproperty.demo', name: 'Hannah Brooks', role: 'operator' },
      { email: 'marcus.webb@atlasproperty.demo', name: 'Marcus Webb', role: 'viewer' },
    ],
  },
];
