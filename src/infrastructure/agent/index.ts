import { StreamingAgentClient } from './StreamingAgentClient';
import type { AgentClient } from './types';

export function createAgentClient(): AgentClient {
  return new StreamingAgentClient();
}

export type { AgentClient, AgentReply, AgentReplyRequest, AgentStreamHandlers } from './types';
