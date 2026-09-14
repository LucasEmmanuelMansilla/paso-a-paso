export type AgentReplyRequest = {
  text: string;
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
