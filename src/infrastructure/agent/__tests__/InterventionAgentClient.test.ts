import { InterventionAgentClient } from '../InterventionAgentClient';
import type { InterventionRequestBody } from '../../../application/sendInterventionMessage';

const body: InterventionRequestBody = {
  trigger_type: 'blocked_app_attempt',
  app_name: 'Instagram',
  steps_today: 100,
  steps_goal: 8000,
  steps_remaining: 50,
  minutes_available: 0,
  day_of_week: 'martes',
  current_time: '16:32',
  streak_days: 1,
  conversation_history: [],
};

describe('InterventionAgentClient', () => {
  it('llama al endpoint de intervención con timeout corto', async () => {
    const request = {
      post: jest.fn(async () => ({
        data: {
          session_id: 'abc',
          reply: '¿Es urgente?',
          turn: 0,
          should_close: false,
        },
      })),
    };
    const client = new InterventionAgentClient(
      request as never,
      async () => undefined,
      2500,
    );
    const reply = await client.reply(body);
    expect(reply.reply).toBe('¿Es urgente?');
    expect(request.post).toHaveBeenCalledWith(
      '/agent/intervention',
      body,
      expect.objectContaining({ timeout: 2500 }),
    );
  });

  it('falla si se agota el tiempo para que la UI use el respaldo', async () => {
    const request = {
      post: jest.fn(async () => {
        throw Object.assign(new Error('timeout'), { code: 'ECONNABORTED' });
      }),
    };
    const client = new InterventionAgentClient(
      request as never,
      async () => undefined,
      2500,
    );
    await expect(client.reply(body)).rejects.toThrow('timeout');
  });

  it('registra el resultado sin el texto de la conversación', async () => {
    const request = { post: jest.fn(async () => ({ data: { ok: true } })) };
    const client = new InterventionAgentClient(
      request as never,
      async () => undefined,
    );
    await client.complete({
      session_id: 'abc',
      trigger_type: 'disable_system_attempt',
      outcome: 'paused_temporarily',
      turn_count: 2,
    });
    expect(request.post).toHaveBeenCalledWith(
      '/agent/intervention/complete',
      {
        session_id: 'abc',
        trigger_type: 'disable_system_attempt',
        outcome: 'paused_temporarily',
        turn_count: 2,
      },
      expect.objectContaining({ timeout: 8000 }),
    );
  });
});
