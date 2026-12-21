import {
  MICROS_PER_USD,
  MODEL_PRICES,
  type ModelPrice,
  UNKNOWN_MODEL_PRICE,
} from '../constants/agent';
import type { AgentResponse } from './llm';

export function priceOf(model: string | null | undefined): ModelPrice {
  return (model && MODEL_PRICES[model]) || UNKNOWN_MODEL_PRICE;
}

export interface UsageTotals {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  costMicros: number;
}

interface TokenCounts {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
}

function costOf(counts: TokenCounts, price: ModelPrice) {
  return (
    counts.input_tokens * price.input +
    counts.output_tokens * price.output +
    (counts.cache_read_input_tokens ?? 0) * price.cacheRead +
    (counts.cache_creation_input_tokens ?? 0) * price.cacheWrite
  );
}

export function usageOf(response: AgentResponse): UsageTotals {
  const { usage } = response;
  const iterations = (usage.iterations ?? []).filter(
    (entry): entry is typeof entry & TokenCounts & { model?: string | null } =>
      'input_tokens' in entry && 'output_tokens' in entry,
  );

  const cost = iterations.length
    ? iterations.reduce(
        (sum, entry) => sum + costOf(entry, priceOf(entry.model ?? response.model)),
        0,
      )
    : costOf(usage, priceOf(response.model));

  return {
    inputTokens: usage.input_tokens,
    outputTokens: usage.output_tokens,
    cacheReadTokens: usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
    costMicros: Math.ceil(cost),
  };
}

export const toUsd = (micros: number) => micros / MICROS_PER_USD;
export const toMicros = (usd: number) => Math.round(usd * MICROS_PER_USD);
