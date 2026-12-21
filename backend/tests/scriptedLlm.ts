import { randomUUID } from 'node:crypto';
import type Anthropic from '@anthropic-ai/sdk';
import type { AgentRequest, AgentResponse, LlmClient } from '../src/agent/llm';

type Block = Anthropic.Beta.Messages.BetaContentBlock;
type Usage = Partial<AgentResponse['usage']>;

export type Turn = (
  request: AgentRequest,
  signal: AbortSignal,
) => AgentResponse | Promise<AgentResponse>;

/** A stand-in for Claude: plays back a fixed list of replies and records every request. */
export class ScriptedLlm implements LlmClient {
  configured = true;
  readonly requests: AgentRequest[] = [];
  private turns: Turn[] = [];

  script(...turns: Turn[]) {
    this.turns = turns;
    this.requests.length = 0;

    return this;
  }

  async createMessage(request: AgentRequest, { signal }: { signal: AbortSignal }) {
    this.requests.push(structuredClone(request));
    const turn = this.turns.shift();

    if (!turn) {
      throw new Error(`The script has no reply for model call ${this.requests.length}`);
    }

    return turn(request, signal);
  }
}

export function message(
  content: Block[],
  stopReason: AgentResponse['stop_reason'],
  usage: Usage = {},
): AgentResponse {
  return {
    id: `msg_${randomUUID()}`,
    type: 'message',
    role: 'assistant',
    model: 'claude-opus-5-5',
    content,
    stop_reason: stopReason,
    stop_sequence: null,
    stop_details: null,
    container: null,
    context_management: null,
    usage: {
      input_tokens: 1_000,
      output_tokens: 200,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
      cache_creation: null,
      server_tool_use: null,
      service_tier: 'standard',
      iterations: null,
      ...usage,
    },
  } as unknown as AgentResponse;
}

export const text = (value: string): Block =>
  ({ type: 'text', text: value, citations: null }) as Block;

export const toolUse = (
  name: string,
  input: Record<string, unknown>,
  id = `toolu_${randomUUID()}`,
) => ({ type: 'tool_use', id, name, input, caller: { type: 'direct' } }) as unknown as Block;

/** A reply that asks for tool calls. */
export const calls =
  (...blocks: Block[]): Turn =>
  () =>
    message([text('Let me check.'), ...blocks], 'tool_use');

/** A final answer. */
export const answer =
  (value: string, usage?: Usage): Turn =>
  () =>
    message([text(value)], 'end_turn', usage);

/** The tool results the runner sent back in a request's last message. */
export function lastToolResults(request: AgentRequest) {
  const last = request.messages.at(-1);

  return Array.isArray(last?.content)
    ? (last.content.filter(
        (b) => b.type === 'tool_result',
      ) as Anthropic.Beta.Messages.BetaToolResultBlockParam[])
    : [];
}
