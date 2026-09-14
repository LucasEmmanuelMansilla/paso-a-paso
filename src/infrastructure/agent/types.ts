import type { AgentActivityContext } from '../../domain/chat';

export type AgentReplyRequest = {
  text: string;
  context: AgentActivityContext;
};

export type AgentReply = {
  text: string;
};

export type AgentStreamHandlers = {
  onChunk?: (accumulatedText: string) => void;
};

export type AgentClient = {
  reply(request: AgentReplyRequest, handlers?: AgentStreamHandlers): Promise<AgentReply>;
};
