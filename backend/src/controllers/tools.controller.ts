import type { Request, Response } from 'express';
import { z } from 'zod';
import { TOOL_ROLES } from '../constants/tools';
import * as toolService from '../services/tool.service';
import { getRequestContext } from '../utils/requestContext';

export const updatePolicySchema = z.object({
  enabled: z.boolean(),
  allowedRoles: z.array(z.enum(TOOL_ROLES)).max(10),
});

export const testToolSchema = z.object({ input: z.unknown().optional() });

const toolName = (req: Request) => String(req.params.name);

export async function list(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json({ tools: await toolService.listTools(user, workspace) });
}

export async function updatePolicy(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json({ tool: await toolService.updatePolicy(user, workspace, toolName(req), req.body) });
}

export async function test(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);
  const { input } = req.body as z.infer<typeof testToolSchema>;

  res.json(await toolService.testTool({ user, workspace }, toolName(req), input));
}
