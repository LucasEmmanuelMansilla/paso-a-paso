import type { AgentClient, AgentReply, AgentReplyRequest, AgentStreamHandlers } from './types';

export const HARDCODED_AGENT_DELAY_MS = 450;

export class HardcodedAgentClient implements AgentClient {
  constructor(
    private readonly replyText: string,
    private readonly delayMs = 0,
  ) {}

  async reply(
    _request: AgentReplyRequest,
    handlers?: AgentStreamHandlers,
  ): Promise<AgentReply> {
    if (this.delayMs > 0) {
      await new Promise<void>(resolve => setTimeout(resolve, this.delayMs));
    }
    handlers?.onChunk?.(this.replyText);
    return { text: this.replyText };
  }
}
