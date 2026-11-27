let mockRandomId: string | null = '0f8fad5b-d9cb-469f-a165-70867728950e';

jest.mock('../../infrastructure/native/modules', () => ({
  nativeClock: { elapsedMs: async () => 0, randomId: async () => mockRandomId },
}));

import {
  configurePersistence,
  createMemoryStore,
  storageKeys,
} from '../../infrastructure/persistence';
import { getInstallationId } from '../../infrastructure/installationId';
import { loadAgentConsent } from '../agentConsentStore';
import { loadPersistedPause } from '../pauseStore';

const DAY = 86_400_000;
const now = 1_800_000_000_000;

describe('datos guardados de la pausa', () => {
  it('sin nada guardado arranca sin pausa corta y con el historial vacío', () => {
    configurePersistence(createMemoryStore());
    expect(loadPersistedPause(now)).toEqual({ shortPause: null, history: [] });
  });

  it('un JSON corrupto vuelve a los valores por defecto', () => {
    configurePersistence(createMemoryStore({ [storageKeys.pause]: '{roto' }));
    expect(loadPersistedPause(now)).toEqual({ shortPause: null, history: [] });
  });

  it('conserva una pausa corta válida y descarta el historial viejo', () => {
    const shortPause = {
      startedAtWallMs: now,
      startedElapsedMs: 5,
      durationMs: 300_000,
    };
    configurePersistence(
      createMemoryStore({
        [storageKeys.pause]: JSON.stringify({
          shortPause,
          history: [
            { atWallMs: now - 100 * DAY, outcome: 'urgent' },
            { atWallMs: now - DAY, outcome: 'pause_anyway' },
          ],
        }),
      }),
    );
    expect(loadPersistedPause(now)).toEqual({
      shortPause,
      history: [{ atWallMs: now - DAY, outcome: 'pause_anyway' }],
    });
  });
});

describe('aceptación del envío de datos', () => {
  it('sin decisión guardada queda sin decidir', () => {
    configurePersistence(createMemoryStore());
    expect(loadAgentConsent()).toBe('unknown');
  });

  it('un valor desconocido queda sin decidir', () => {
    configurePersistence(
      createMemoryStore({ [storageKeys.agentConsent]: '"quizas"' }),
    );
    expect(loadAgentConsent()).toBe('unknown');
  });

  it('recuerda el rechazo', () => {
    configurePersistence(
      createMemoryStore({ [storageKeys.agentConsent]: '"declined"' }),
    );
    expect(loadAgentConsent()).toBe('declined');
  });
});

describe('identificador de instalación', () => {
  it('se crea una vez y es estable entre lecturas', async () => {
    configurePersistence(createMemoryStore());
    const first = await getInstallationId();
    mockRandomId = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
    expect(await getInstallationId()).toBe(first);
  });

  it('sin módulo nativo falla en lugar de inventar un id', async () => {
    configurePersistence(createMemoryStore());
    mockRandomId = null;
    await expect(getInstallationId()).rejects.toThrow();
  });
});
