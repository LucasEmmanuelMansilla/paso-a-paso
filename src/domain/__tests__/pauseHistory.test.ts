import { addPauseHistory, prunePauseHistory } from '../pauseHistory';

const DAY = 86_400_000;
const now = 1_800_000_000_000;

describe('historial de pausas', () => {
  it('descarta las pausas de hace más de 90 días y conserva las recientes', () => {
    const history = prunePauseHistory(
      [
        { atWallMs: now - 91 * DAY, outcome: 'urgent' },
        { atWallMs: now - DAY, outcome: 'pause_anyway' },
      ],
      now,
    );
    expect(history).toEqual([{ atWallMs: now - DAY, outcome: 'pause_anyway' }]);
  });

  it('ordena de la más nueva a la más vieja', () => {
    const history = addPauseHistory(
      [{ atWallMs: now - 2 * DAY, outcome: 'short_pause_5' }],
      'agent_unavailable',
      now,
    );
    expect(history.map(entry => entry.outcome)).toEqual([
      'agent_unavailable',
      'short_pause_5',
    ]);
  });

  it('ignora datos guardados corruptos', () => {
    expect(prunePauseHistory('basura', now)).toEqual([]);
    expect(
      prunePauseHistory(
        [{ atWallMs: 'ayer', outcome: 'urgent' }, { outcome: 'otro' }],
        now,
      ),
    ).toEqual([]);
  });
});
