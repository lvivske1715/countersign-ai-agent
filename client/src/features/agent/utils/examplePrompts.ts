/** Ready-made tasks for the demo workspaces, written against their seeded data. */
const EXAMPLES: Record<string, string[]> = {
  'lumen-dental': [
    'Find Olivia Bennett and book her the earliest hygienist appointment this week, then create a task to call her the day before.',
    'Which open tasks are due in the next few days? Summarise them by priority.',
    'Rahul Mehta from Northwind Logistics wants a check-up. Find two open times with Dr. Marsh next week and email him the options.',
  ],
  'atlas-property': [
    'Book Sarah Kim a viewing at 14 Harbor St for tomorrow afternoon and add a follow-up task for the day after.',
    'List the open tasks linked to Michael Torres and tell me which is most urgent.',
    'Find the next free consultation slot at the main office and email Emily Carter to offer it.',
  ],
};

const GENERIC = [
  'Which open tasks are due this week? Summarise them by priority.',
  'Find the next free slot on any calendar and create a task to fill it.',
];

export function examplePrompts(workspaceSlug: string) {
  return EXAMPLES[workspaceSlug] ?? GENERIC;
}
