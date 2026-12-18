import { z } from 'zod';
import { bookSlotTool, findOpenSlots } from './calendar.tools';
import { createTaskTool, listTasksTool, searchContacts } from './crm.tools';
import { sendEmailTool } from './email.tools';
import type { ToolDefinition } from './types';

/** Every tool the agent can be given. Order is the order shown in the app. */
export const TOOLS: readonly ToolDefinition[] = [
  searchContacts,
  listTasksTool,
  findOpenSlots,
  createTaskTool,
  bookSlotTool,
  sendEmailTool,
];

const byName = new Map(TOOLS.map((tool) => [tool.name, tool]));

export function findTool(name: string) {
  return byName.get(name);
}

/** Drops the regex zod adds next to `format` (uuid, date-time): long, and noise for the model. */
function withoutFormatPatterns(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(withoutFormatPatterns);
  }

  if (!node || typeof node !== 'object') {
    return node;
  }

  const entries = Object.entries(node as Record<string, unknown>).filter(
    ([key]) => !(key === 'pattern' && 'format' in node),
  );

  return Object.fromEntries(entries.map(([key, value]) => [key, withoutFormatPatterns(value)]));
}

/** The tool's input as JSON Schema: what the model is shown, and what the tester renders. */
export function toolInputSchema(tool: ToolDefinition) {
  const schema = withoutFormatPatterns(z.toJSONSchema(tool.input, { io: 'input' }));

  delete (schema as { $schema?: string }).$schema;

  return schema as Record<string, unknown>;
}
