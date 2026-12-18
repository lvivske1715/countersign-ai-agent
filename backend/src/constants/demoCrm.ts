import type { TaskPriority, TaskStatus } from './crm';

interface DemoContact {
  name: string;
  email: string;
  phone: string;
  company?: string;
  notes: string;
}

interface DemoResource {
  name: string;
  description: string;
  weekdays: number[];
  opensAt: number;
  closesAt: number;
  slotMinutes: number;
}

interface DemoBooking {
  contact: string;
  resource: string;
  openDay: number;
  slot: number;
  note: string;
}

interface DemoTask {
  title: string;
  contact?: string;
  dueInDays?: number;
  priority: TaskPriority;
  status?: TaskStatus;
  notes?: string;
}

interface DemoEmail {
  contact: string;
  subject: string;
  body: string;
  daysAgo: number;
}

export interface DemoCrm {
  contacts: DemoContact[];
  resources: DemoResource[];
  bookings: DemoBooking[];
  tasks: DemoTask[];
  emails: DemoEmail[];
}

const WEEKDAYS = [1, 2, 3, 4, 5];
const hours = (h: number, m = 0) => h * 60 + m;

export const DEMO_CRM: Record<string, DemoCrm> = {
  'lumen-dental': {
    contacts: [
      {
        name: 'Olivia Bennett',
        email: 'olivia.bennett@example.com',
        phone: '+44 7700 900112',
        notes: 'Prefers early-morning appointments. Due for her six-month check-up.',
      },
      {
        name: 'James Whitfield',
        email: 'james.whitfield@example.com',
        phone: '+44 7700 900348',
        notes: 'Crown fitted in October. Needs a review appointment.',
      },
      {
        name: 'Amara Okafor',
        email: 'amara.okafor@example.com',
        phone: '+44 7700 900571',
        notes:
          'New patient, referred by Olivia Bennett. Nervous about treatment: offer longer slots.',
      },
      {
        name: 'Tom Hargreaves',
        email: 'tom.hargreaves@example.com',
        phone: '+44 7700 900263',
        notes: 'Missed his last hygiene appointment. Call before rebooking.',
      },
      {
        name: 'Chloe Adams',
        email: 'chloe.adams@example.com',
        phone: '+44 7700 900804',
        notes: 'Asked about aligners through the website form.',
      },
      {
        name: 'Rahul Mehta',
        email: 'rahul.mehta@northwind.example.com',
        phone: '+44 7700 900936',
        company: 'Northwind Logistics',
        notes: 'Covered by the Northwind corporate dental plan.',
      },
      {
        name: 'Grace Liu',
        email: 'grace.liu@example.com',
        phone: '+44 7700 900457',
        notes: 'Whitening enquiry. Wants the price list.',
      },
      {
        name: 'Daniel Foster',
        email: 'daniel.foster@example.com',
        phone: '+44 7700 900689',
        notes: 'Emergency visit last week for a chipped incisor.',
      },
    ],
    resources: [
      {
        name: 'Chair 1 · Dr. Marsh',
        description: 'Check-ups, fillings and consultations',
        weekdays: WEEKDAYS,
        opensAt: hours(9),
        closesAt: hours(17),
        slotMinutes: 30,
      },
      {
        name: 'Chair 2 · Hygienist',
        description: 'Scale and polish, hygiene visits',
        weekdays: [...WEEKDAYS, 6],
        opensAt: hours(8, 30),
        closesAt: hours(16, 30),
        slotMinutes: 45,
      },
    ],
    bookings: [
      {
        contact: 'Olivia Bennett',
        resource: 'Chair 1 · Dr. Marsh',
        openDay: 0,
        slot: 1,
        note: 'Six-month check-up',
      },
      {
        contact: 'James Whitfield',
        resource: 'Chair 1 · Dr. Marsh',
        openDay: 1,
        slot: 6,
        note: 'Crown review',
      },
      {
        contact: 'Rahul Mehta',
        resource: 'Chair 2 · Hygienist',
        openDay: 0,
        slot: 3,
        note: 'Hygiene visit (corporate plan)',
      },
      {
        contact: 'Daniel Foster',
        resource: 'Chair 1 · Dr. Marsh',
        openDay: 2,
        slot: 0,
        note: 'Follow-up on repaired incisor',
      },
    ],
    tasks: [
      {
        title: 'Call Tom to rebook his hygiene visit',
        contact: 'Tom Hargreaves',
        dueInDays: 1,
        priority: 'high',
      },
      {
        title: 'Send Grace the whitening price list',
        contact: 'Grace Liu',
        dueInDays: 2,
        priority: 'normal',
      },
      {
        title: 'Review the X-ray of James’s crown',
        contact: 'James Whitfield',
        dueInDays: 5,
        priority: 'normal',
      },
      { title: 'Reorder composite resin', dueInDays: 7, priority: 'low' },
      {
        title: 'Confirm Daniel’s emergency follow-up',
        contact: 'Daniel Foster',
        priority: 'high',
        status: 'done',
      },
    ],
    emails: [
      {
        contact: 'Amara Okafor',
        subject: 'Welcome to Lumen Dental Studio',
        body: 'Hi Amara,\n\nThank you for registering with us. Olivia mentioned you’d prefer a relaxed first visit, so we’ll leave extra time for it.\n\nBest wishes,\nLumen Dental Studio',
        daysAgo: 2,
      },
      {
        contact: 'Daniel Foster',
        subject: 'Aftercare for your repaired tooth',
        body: 'Hi Daniel,\n\nA quick reminder to avoid very hard foods on that side for the next few days. If the tooth feels sensitive, call us.\n\nBest wishes,\nLumen Dental Studio',
        daysAgo: 6,
      },
    ],
  },
  'atlas-property': {
    contacts: [
      {
        name: 'Sarah Kim',
        email: 'sarah.kim@example.com',
        phone: '+1 212 555 0142',
        notes: 'Looking for a two-bed near Harbor Street, up to $3,200 a month. Pre-approved.',
      },
      {
        name: 'Michael Torres',
        email: 'michael.torres@example.com',
        phone: '+1 212 555 0178',
        notes: 'Selling a three-bed in Riverside. Wants a valuation.',
      },
      {
        name: 'Emily Carter',
        email: 'emily.carter@example.com',
        phone: '+1 312 555 0110',
        notes: 'Moving from Chicago in February. Can only view on Saturdays.',
      },
      {
        name: 'David Nguyen',
        email: 'david.nguyen@brightline.example.com',
        phone: '+1 646 555 0193',
        company: 'Brightline Ventures',
        notes: 'Corporate lease: four apartments for new staff.',
      },
      {
        name: 'Jessica Patel',
        email: 'jessica.patel@example.com',
        phone: '+1 917 555 0126',
        notes: 'Viewed 14 Harbor St 3B. Asked about parking.',
      },
      {
        name: 'Robert Hayes',
        email: 'robert.hayes@example.com',
        phone: '+1 718 555 0167',
        notes: 'Landlord with six units. Wants a property management quote.',
      },
      {
        name: 'Laura Simmons',
        email: 'laura.simmons@example.com',
        phone: '+1 347 555 0185',
        notes: 'First-time buyer. Would like an introduction to a mortgage broker.',
      },
      {
        name: 'Kevin O’Brien',
        email: 'kevin.obrien@example.com',
        phone: '+1 212 555 0131',
        notes: 'Lease renewal due at the end of January.',
      },
    ],
    resources: [
      {
        name: 'Viewing · 14 Harbor St, 3B',
        description: 'Two-bed apartment, $3,150 a month',
        weekdays: [...WEEKDAYS, 6],
        opensAt: hours(10),
        closesAt: hours(18),
        slotMinutes: 60,
      },
      {
        name: 'Viewing · 88 Riverside Dr',
        description: 'Three-bed townhouse for sale',
        weekdays: [2, 3, 4, 5, 6],
        opensAt: hours(11),
        closesAt: hours(17),
        slotMinutes: 60,
      },
      {
        name: 'Consultation · Main office',
        description: 'Valuations, landlord and buyer meetings',
        weekdays: WEEKDAYS,
        opensAt: hours(9),
        closesAt: hours(17),
        slotMinutes: 30,
      },
    ],
    bookings: [
      {
        contact: 'Sarah Kim',
        resource: 'Viewing · 14 Harbor St, 3B',
        openDay: 0,
        slot: 2,
        note: 'Second viewing, bringing her partner',
      },
      {
        contact: 'Michael Torres',
        resource: 'Consultation · Main office',
        openDay: 1,
        slot: 4,
        note: 'Valuation meeting',
      },
      {
        contact: 'David Nguyen',
        resource: 'Viewing · 88 Riverside Dr',
        openDay: 1,
        slot: 1,
        note: 'Corporate lease shortlist',
      },
    ],
    tasks: [
      {
        title: 'Send Jessica the parking details for 3B',
        contact: 'Jessica Patel',
        dueInDays: 1,
        priority: 'high',
      },
      {
        title: 'Prepare the Riverside valuation',
        contact: 'Michael Torres',
        dueInDays: 3,
        priority: 'normal',
      },
      {
        title: 'Draft a management quote for Robert',
        contact: 'Robert Hayes',
        dueInDays: 4,
        priority: 'normal',
      },
      {
        title: 'Introduce Laura to a mortgage broker',
        contact: 'Laura Simmons',
        dueInDays: 6,
        priority: 'low',
      },
      {
        title: 'Collect Kevin’s renewal documents',
        contact: 'Kevin O’Brien',
        priority: 'normal',
        status: 'done',
      },
    ],
    emails: [
      {
        contact: 'Jessica Patel',
        subject: 'Thanks for viewing 14 Harbor St, 3B',
        body: 'Hi Jessica,\n\nThanks for coming to see the apartment today. I’m checking parking options with the building and will get back to you this week.\n\nBest,\nAtlas Property Group',
        daysAgo: 3,
      },
      {
        contact: 'Michael Torres',
        subject: 'Your Riverside valuation',
        body: 'Hi Michael,\n\nThanks for the call. We’ll put together a valuation of your Riverside home and go through it with you at the office.\n\nBest,\nAtlas Property Group',
        daysAgo: 1,
      },
    ],
  },
};
