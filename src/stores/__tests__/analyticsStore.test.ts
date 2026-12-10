import { PENDING_MILESTONES_LIMIT } from '../../domain/analyticsEvents';
import {
  configurePersistence,
  createMemoryStore,
  loadJson,
  storageKeys,
  type KeyValueStore,
} from '../../infrastructure/persistence';
import { DEFAULT_ANALYTICS, loadPersistedAnalytics } from '../analyticsStore';

const granted = {
  activity: true,
  accessibility: true,
  overlay: true,
  notifications: false,
  exact_alarms: true,
};

/** Carga el store desde cero sobre lo guardado, como en un arranque nuevo. */
function freshStore(kv: KeyValueStore) {
  configurePersistence(kv);
  let store!: typeof import('../analyticsStore').useAnalyticsStore;
  jest.isolateModules(() => {
    // El registro aislado tiene su propia copia de persistence: hay que configurarla.
    require('../../infrastructure/persistence').configurePersistence(kv);
    store = require('../analyticsStore').useAnalyticsStore;
  });
  return store;
}

describe('datos guardados de la analítica', () => {
  it('sin nada guardado (instalación nueva o actualizada) arranca encendida', () => {
    configurePersistence(createMemoryStore());
    expect(loadPersistedAnalytics()).toEqual(DEFAULT_ANALYTICS);
    expect(DEFAULT_ANALYTICS.enabled).toBe(true);
  });

  it('un JSON corrupto vuelve a los valores por defecto', () => {
    configurePersistence(
      createMemoryStore({ [storageKeys.analytics]: '{roto' }),
    );
    expect(loadPersistedAnalytics()).toEqual(DEFAULT_ANALYTICS);
  });

  it('respeta la analítica apagada', () => {
    configurePersistence(
      createMemoryStore({
        [storageKeys.analytics]: JSON.stringify({ enabled: false }),
      }),
    );
    expect(loadPersistedAnalytics().enabled).toBe(false);
  });

  it('descarta campos con forma inválida sin perder los válidos', () => {
    configurePersistence(
      createMemoryStore({
        [storageKeys.analytics]: JSON.stringify({
          enabled: 'no',
          firstMinutesLogged: true,
          lastPermissions: { activity: true },
          pending: [
            { name: 'minutes_redeemed', origin: 'lock' },
            { name: 'minutes_redeemed', origin: 'com.instagram.android' },
            { name: 'blocked_app_opened' },
            'texto',
          ],
        }),
      }),
    );
    expect(loadPersistedAnalytics()).toEqual({
      enabled: true,
      firstMinutesLogged: true,
      lastPermissions: null,
      pending: [{ name: 'minutes_redeemed', origin: 'lock' }],
    });
  });

  it('nunca carga más hitos pendientes que el tope', () => {
    const pending = Array.from(
      { length: PENDING_MILESTONES_LIMIT + 10 },
      () => ({
        name: 'block_enabled',
      }),
    );
    configurePersistence(
      createMemoryStore({
        [storageKeys.analytics]: JSON.stringify({ pending }),
      }),
    );
    expect(loadPersistedAnalytics().pending).toHaveLength(
      PENDING_MILESTONES_LIMIT,
    );
  });
});

describe('store de la analítica', () => {
  it('el interruptor apagado se conserva al reabrir la app', () => {
    const kv = createMemoryStore();
    freshStore(kv).getState().setEnabled(false);
    expect(freshStore(kv).getState().enabled).toBe(false);
  });

  it('guarda los primeros minutos y los últimos permisos', () => {
    const kv = createMemoryStore();
    const store = freshStore(kv);
    store.getState().markFirstMinutesLogged();
    store.getState().setLastPermissions(granted);
    const reopened = freshStore(kv).getState();
    expect(reopened.firstMinutesLogged).toBe(true);
    expect(reopened.lastPermissions).toEqual(granted);
  });

  it('la cola se guarda y se vacía al tomarla', () => {
    const kv = createMemoryStore();
    const store = freshStore(kv);
    store.getState().enqueue({ name: 'minutes_redeemed', origin: 'lock' });
    store.getState().enqueue({ name: 'first_minutes_earned' });
    expect(freshStore(kv).getState().pending).toHaveLength(2);

    const reopened = freshStore(kv);
    expect(reopened.getState().takePending()).toEqual([
      { name: 'minutes_redeemed', origin: 'lock' },
      { name: 'first_minutes_earned' },
    ]);
    expect(reopened.getState().pending).toEqual([]);
    expect(
      loadJson<{ pending: unknown[] }>(storageKeys.analytics, { pending: [1] })
        .pending,
    ).toEqual([]);
  });

  it('vaciar la cola la borra también de lo guardado', () => {
    const kv = createMemoryStore();
    const store = freshStore(kv);
    store.getState().enqueue({ name: 'block_enabled' });
    store.getState().clearPending();
    expect(freshStore(kv).getState().pending).toEqual([]);
  });
});
