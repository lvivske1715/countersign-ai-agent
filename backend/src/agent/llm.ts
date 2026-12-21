import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env';

export type AgentRequest = Anthropic.Beta.Messages.MessageCreateParamsNonStreaming;
export type AgentResponse = Anthropic.Beta.Messages.BetaMessage;

export interface LlmClient {
  readonly configured: boolean;
  createMessage(request: AgentRequest, options: { signal: AbortSignal }): Promise<AgentResponse>;
}

class AnthropicLlmClient implements LlmClient {
  private client?: Anthropic;

  get configured() {
    return Boolean(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN);
  }

  createMessage(request: AgentRequest, { signal }: { signal: AbortSignal }) {
    this.client ??= new Anthropic({ maxRetries: 2, timeout: 120_000 });

    return this.client.beta.messages.create(request, { signal });
  }
}

let current: LlmClient = new AnthropicLlmClient();

export function getLlmClient() {
  return current;
}

export function setLlmClient(client: LlmClient) {
  current = client;
}
