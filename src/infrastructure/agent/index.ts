import { t } from '../../i18n';
import { HARDCODED_AGENT_DELAY_MS, HardcodedAgentClient } from './HardcodedAgentClient';
import type { AgentClient } from './types';

export function createAgentClient(): AgentClient {
  return new HardcodedAgentClient(t('chat.agentReply'), HARDCODED_AGENT_DELAY_MS);
}

export type { AgentClient, AgentReply, AgentReplyRequest } from './types';
