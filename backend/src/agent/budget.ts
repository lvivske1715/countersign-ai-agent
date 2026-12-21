import { RUN_LIMITS } from '../constants/agent';
import type { AgentRequest } from './llm';
import { priceOf } from './pricing';

export function estimateInputMicros(request: Omit<AgentRequest, 'max_tokens'>) {
  const chars = JSON.stringify([request.system, request.tools, request.messages]).length;

  return Math.ceil(chars / 3) * priceOf(request.model).cacheWrite;
}

export type TurnPlan =
  | { ok: true; maxTokens: number; estimatedInputMicros: number }
  | { ok: false; estimatedInputMicros: number; remainingMicros: number };

export function planTurn(
  request: Omit<AgentRequest, 'max_tokens'>,
  { limitMicros, spentMicros }: { limitMicros: number; spentMicros: number },
): TurnPlan {
  const remainingMicros = limitMicros - spentMicros;
  const estimatedInputMicros = estimateInputMicros(request);
  const affordable = Math.floor(
    (remainingMicros - estimatedInputMicros) / priceOf(request.model).output,
  );

  if (affordable < RUN_LIMITS.minOutputTokens) {
    return { ok: false, estimatedInputMicros, remainingMicros: Math.max(0, remainingMicros) };
  }

  return {
    ok: true,
    maxTokens: Math.min(RUN_LIMITS.maxOutputTokens, affordable),
    estimatedInputMicros,
  };
}
