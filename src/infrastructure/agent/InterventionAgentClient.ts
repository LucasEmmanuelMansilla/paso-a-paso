import api from '../../api';
import { hydrateAuth } from '../../application/auth';
import type { InterventionCompleteBody, InterventionRequestBody } from '../../application/sendInterventionMessage';
import { INTERVENTION_TIMEOUT_MS } from '../../domain/intervention';
import type { InterventionReply } from '../../domain/intervention';

export class InterventionAgentClient {
  constructor(
    private readonly request: typeof api = api,
    private readonly ensureAuth: () => Promise<void> = () => hydrateAuth(),
    private readonly timeoutMs = INTERVENTION_TIMEOUT_MS,
  ) {}

  async reply(body: InterventionRequestBody): Promise<InterventionReply> {
    await this.ensureAuth();
    const { data } = await this.request.post<InterventionReply>('/agent/intervention', body, {
      timeout: this.timeoutMs,
    });
    if (!data?.reply?.trim()) {
      throw new Error('agent_empty');
    }
    return data;
  }

  async complete(body: InterventionCompleteBody): Promise<void> {
    await this.ensureAuth();
    await this.request.post('/agent/intervention/complete', body, {
      timeout: 8000,
    });
  }
}

let shared: InterventionAgentClient | null = null;

export function createInterventionAgentClient(): InterventionAgentClient {
  if (!shared) {
    shared = new InterventionAgentClient();
  }
  return shared;
}
