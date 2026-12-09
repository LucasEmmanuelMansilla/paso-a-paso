import { motionExplanation } from '../setup/permissionsCopy';

describe('permissionsCopy', () => {
  it('en Android 13 o superior avisa de las notificaciones', () => {
    expect(motionExplanation(33)).toBe(
      'Cuenta tus pasos para ganar minutos. También pediremos notificaciones para avisarte de tus pasos y del bloqueo. Son opcionales.',
    );
  });

  it('antes de Android 13 no menciona las notificaciones', () => {
    expect(motionExplanation(32)).toBe('Cuenta tus pasos para ganar minutos.');
  });
});
