import { buildInterventionRequestBody, interventionFallback } from '../sendInterventionMessage';
import type { InterventionContext } from '../../domain/intervention';

const context: InterventionContext = {
  triggerType: 'blocked_app_attempt',
  appName: 'Instagram',
  stepsToday: 1200,
  stepsGoal: 8000,
  stepsRemaining: 40,
  minutesAvailable: 0,
  dayOfWeek: 'martes',
  currentTime: '16:32',
  streakDays: 4,
};

describe('sendInterventionMessage', () => {
  it('arma el body con el historial de esta sesión y sin arrastrar el chat general', () => {
    const body = buildInterventionRequestBody({
      context,
      sessionId: 'ses-1',
      history: [
        { role: 'assistant', content: '¿Es urgente?' },
        { role: 'user', content: 'sí' },
      ],
      message: 'sí',
    });
    expect(body.trigger_type).toBe('blocked_app_attempt');
    expect(body.session_id).toBe('ses-1');
    expect(body.app_name).toBe('Instagram');
    expect(body.conversation_history).toEqual([
      { role: 'assistant', content: '¿Es urgente?' },
      { role: 'user', content: 'sí' },
    ]);
    expect(body.conversation_history.some(item => item.content.includes('pasos llevo'))).toBe(
      false,
    );
    expect(body.pause_already_active).toBe(false);
    expect(body.pause_remaining_minutes).toBe(0);
    expect(body.outside_schedule).toBe(false);
  });

  it('avisa al servidor si ya hay una pausa temporal activa', () => {
    const body = buildInterventionRequestBody({
      context: {
        ...context,
        triggerType: 'disable_system_attempt',
        pauseAlreadyActive: true,
        pauseRemainingMinutes: 18,
      },
      history: [],
    });
    expect(body.pause_already_active).toBe(true);
    expect(body.pause_remaining_minutes).toBe(18);
  });

  it('avisa al servidor si está fuera del horario de bloqueo', () => {
    const body = buildInterventionRequestBody({
      context: {
        ...context,
        triggerType: 'disable_system_attempt',
        outsideSchedule: true,
        scheduleReason: 'after_end',
      },
      history: [],
    });
    expect(body.outside_schedule).toBe(true);
    expect(body.schedule_reason).toBe('after_end');
  });

  it('omite session_id si todavía no hay sesión', () => {
    const body = buildInterventionRequestBody({
      context: { ...context, triggerType: 'disable_system_attempt' },
      history: [],
    });
    expect(body.session_id).toBeUndefined();
    expect(body.trigger_type).toBe('disable_system_attempt');
    expect(body.conversation_history).toEqual([]);
  });

  it('usa el aviso de fuera de horario si el agente no responde', () => {
    expect(
      interventionFallback('disable_system_attempt', {
        ...context,
        triggerType: 'disable_system_attempt',
        outsideSchedule: true,
        scheduleReason: 'after_end',
      }),
    ).toContain('No hace falta pausar');
  });
});
