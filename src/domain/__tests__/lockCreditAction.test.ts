import {
  clampLockMinutes,
  defaultLockMinutes,
  lockCreditAction,
} from '../lockCreditAction';

describe('lockCreditAction', () => {
  it('permite canjear cuando el saldo cubre el coste', () => {
    expect(lockCreditAction(10 * 60_000, 5)).toEqual({
      kind: 'redeem',
      availableMinutes: 10,
      costMinutes: 5,
    });
  });

  it('si el coste supera el saldo, propone todos los minutos disponibles', () => {
    expect(lockCreditAction(2 * 60_000, 5)).toEqual({
      kind: 'redeem',
      availableMinutes: 2,
      costMinutes: 2,
    });
  });

  it('marca vacío si no hay ni un minuto', () => {
    expect(lockCreditAction(59_000, 5)).toEqual({
      kind: 'empty',
      availableMinutes: 0,
      costMinutes: 5,
    });
  });

  it('si el coste es 0 pero hay saldo, propone 1 minuto', () => {
    expect(lockCreditAction(10 * 60_000, 0)).toEqual({
      kind: 'redeem',
      availableMinutes: 10,
      costMinutes: 1,
    });
  });
});

describe('clampLockMinutes', () => {
  it('limita al saldo y nunca baja de 1', () => {
    expect(clampLockMinutes(0, 8)).toBe(1);
    expect(clampLockMinutes(20, 8)).toBe(8);
    expect(defaultLockMinutes(8, 10)).toBe(8);
  });
});
