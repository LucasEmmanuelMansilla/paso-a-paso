import { MINUTE_MS } from './defaults';

export function formatMinutes(ms: number): string {
  const total = Math.max(0, Math.round(ms / MINUTE_MS));
  return `${total} min`;
}

/** Tiempo que queda, redondeado hacia arriba: mientras quede algo nunca dice «0 min». */
export function formatRemaining(ms: number): string {
  return `${Math.max(0, Math.ceil(ms / MINUTE_MS))} min`;
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatSteps(steps: number): string {
  return new Intl.NumberFormat('es-ES').format(Math.max(0, Math.floor(steps)));
}

export function formatKm(meters: number): string {
  return `${(Math.max(0, meters) / 1000).toFixed(2)} km`;
}

export function greetingForHour(hour: number): string {
  if (hour < 6) {
    return 'Buenas noches';
  }
  if (hour < 12) {
    return 'Buenos días';
  }
  if (hour < 20) {
    return 'Buenas tardes';
  }
  return 'Buenas noches';
}

export function formatTimeMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function parseTimeMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) {
    return null;
  }
  return hours * 60 + minutes;
}

export function maskClockInput(raw: string, previous = ''): string {
  const requestedDigits = raw.replace(/\D/g, '').slice(0, 4);
  const prevDigits = previous.replace(/\D/g, '');
  const deleting = raw.length < previous.length || requestedDigits.length < prevDigits.length;

  let digits = '';
  for (const char of requestedDigits) {
    const next = digits + char;
    if (!isValidClockDigits(next)) {
      break;
    }
    digits = next;
  }

  if (digits.length === 0) {
    return '';
  }
  if (digits.length < 2) {
    return digits;
  }
  if (digits.length === 2) {
    return deleting ? digits : `${digits}:`;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function isValidClockDigits(digits: string): boolean {
  if (digits.length < 1 || digits.length > 4) {
    return false;
  }
  if (Number(digits[0]) > 2) {
    return false;
  }
  if (digits.length >= 2 && Number(digits.slice(0, 2)) > 23) {
    return false;
  }
  if (digits.length >= 3 && Number(digits[2]) > 5) {
    return false;
  }
  if (digits.length >= 4 && Number(digits.slice(2, 4)) > 59) {
    return false;
  }
  return true;
}
