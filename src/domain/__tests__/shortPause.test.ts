import { MutableClock } from '../clock';
import {
  createShortPause,
  isShortPauseActive,
  shortPauseEndElapsedMs,
  shortPauseEndWallMs,
  shortPauseRemainingMs,
} from '../shortPause';

describe('pausa corta', () => {
  it('dura los minutos elegidos y termina sola', () => {
    const clock = new MutableClock(1_700_000_000_000, 50_000);
    const pause = createShortPause(5, clock);
    clock.advance(4 * 60_000);
    expect(shortPauseRemainingMs(pause, clock)).toBe(60_000);
    clock.advance(60_000);
    expect(isShortPauseActive(pause, clock)).toBe(false);
  });

  it('adelantar la hora del sistema no la alarga ni la acorta', () => {
    const clock = new MutableClock(1_700_000_000_000, 50_000);
    const pause = createShortPause(10, clock);
    clock.wall += 3 * 3_600_000;
    expect(shortPauseRemainingMs(pause, clock)).toBe(10 * 60_000);
    clock.elapsed += 10 * 60_000;
    expect(isShortPauseActive(pause, clock)).toBe(false);
  });

  it('un reinicio del teléfono la da por terminada', () => {
    const clock = new MutableClock(1_700_000_000_000, 5_000_000);
    const pause = createShortPause(10, clock);
    clock.elapsed = 30_000;
    clock.wall += 2 * 60_000;
    expect(isShortPauseActive(pause, clock)).toBe(false);
    expect(shortPauseEndElapsedMs(pause, clock)).toBe(0);
  });

  it('informa el fin en ambos relojes', () => {
    const clock = new MutableClock(1_700_000_000_000, 50_000);
    const pause = createShortPause(5, clock);
    clock.advance(60_000);
    expect(shortPauseEndElapsedMs(pause, clock)).toBe(50_000 + 5 * 60_000);
    expect(shortPauseEndWallMs(pause, clock)).toBe(
      1_700_000_000_000 + 5 * 60_000,
    );
  });

  it('solo acepta 5 o 10 minutos', () => {
    const clock = new MutableClock(0, 0);
    expect(() => createShortPause(7 as 5, clock)).toThrow();
  });

  it('sin pausa no queda tiempo', () => {
    const clock = new MutableClock(0, 0);
    expect(shortPauseRemainingMs(null, clock)).toBe(0);
    expect(shortPauseEndWallMs(null, clock)).toBeNull();
  });
});
