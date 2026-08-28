import { formatTimeMinutes, maskClockInput, parseTimeMinutes } from '../format';

describe('parseTimeMinutes', () => {
  it('acepta una hora completa', () => {
    expect(parseTimeMinutes('08:30')).toBe(8 * 60 + 30);
    expect(parseTimeMinutes('23:59')).toBe(23 * 60 + 59);
  });

  it('rechaza valores incompletos o inválidos', () => {
    expect(parseTimeMinutes('')).toBeNull();
    expect(parseTimeMinutes('08')).toBeNull();
    expect(parseTimeMinutes('08:')).toBeNull();
    expect(parseTimeMinutes('08:3')).toBeNull();
    expect(parseTimeMinutes('24:00')).toBeNull();
    expect(parseTimeMinutes('12:60')).toBeNull();
  });
});

describe('formatTimeMinutes', () => {
  it('formatea con dos dígitos', () => {
    expect(formatTimeMinutes(8 * 60 + 5)).toBe('08:05');
  });
});

describe('maskClockInput', () => {
  it('deja pasar solo dígitos', () => {
    expect(maskClockInput('ab')).toBe('');
    expect(maskClockInput('1a')).toBe('1');
  });

  it('inserta los dos puntos al completar dos dígitos', () => {
    expect(maskClockInput('0', '')).toBe('0');
    expect(maskClockInput('08', '0')).toBe('08:');
  });

  it('completa minutos después de los dos puntos', () => {
    expect(maskClockInput('08:3', '08:')).toBe('08:3');
    expect(maskClockInput('08:30', '08:3')).toBe('08:30');
  });

  it('no reinserta los dos puntos al borrar', () => {
    expect(maskClockInput('08', '08:')).toBe('08');
    expect(maskClockInput('0', '08')).toBe('0');
    expect(maskClockInput('', '0')).toBe('');
  });

  it('rechaza horas y minutos imposibles', () => {
    expect(maskClockInput('3', '')).toBe('');
    expect(maskClockInput('24', '2')).toBe('2');
    expect(maskClockInput('08:6', '08:')).toBe('08:');
  });

  it('limita a cuatro dígitos', () => {
    expect(maskClockInput('08:309', '08:30')).toBe('08:30');
  });
});
