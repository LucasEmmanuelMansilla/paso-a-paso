import type { Clock } from '../domain/clock';
import {
  createChatMessage,
  isSendableChatText,
  type AgentActivityContext,
  type ChatMessage,
} from '../domain/chat';
import { createAgentClient, type AgentClient } from '../infrastructure/agent';

export function buildOutgoingChatMessage(params: {
  text: string;
  clock: Clock;
  nonce: string;
}): ChatMessage | null {
  if (!isSendableChatText(params.text)) {
    return null;
  }
  return createChatMessage({
    role: 'user',
    text: params.text,
    createdAtMs: params.clock.wallMs(),
    nonce: params.nonce,
  });
}

export async function requestAgentReply(params: {
  message: ChatMessage;
  context: AgentActivityContext;
  clock: Clock;
  nonce: string;
  client?: AgentClient;
}): Promise<ChatMessage> {
  const client = params.client ?? createAgentClient();
  const reply = await client.reply({
    text: params.message.text,
    context: params.context,
  });
  return createChatMessage({
    role: 'agent',
    text: reply.text,
    createdAtMs: params.clock.wallMs(),
    nonce: params.nonce,
  });
}
