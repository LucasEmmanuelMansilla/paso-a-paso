jest.mock('../../infrastructure/native/modules', () => ({
  nativeClock: {
    elapsedMs: async () => 5_000_000,
    randomId: async () => '00000000-0000-4000-8000-000000000001',
  },
  nativeActivity: undefined,
  nativeAppBlock: undefined,
  nativeSchedule: undefined,
  activityEvents: () => null,
  syncNativePolicy: async () => undefined,
  isAndroid: true,
  isIOS: false,
}));

jest.mock('../startUnlock', () => {
  const actual = jest.requireActual('../startUnlock');
  return {
    ...actual,
    startUnlock: (params: { ledger: unknown; sessions: unknown }) => ({
      ledger: params.ledger,
      sessions: params.sessions,
      grantedMs: mockGrantedMs,
    }),
    startEmergencyUnlock: (params: { ledger: unknown; sessions: unknown }) => ({
      ledger: params.ledger,
      sessions: params.sessions,
      grantedMs: mockGrantedMs,
    }),
  };
});

let mockGrantedMs = 600_000;

import { configureAnalyticsSink, resumeAfterLock } from '../analytics';
import {
  choosePauseChatAlternative,
  choosePauseChatShortPause,
  closePauseChat,
} from '../pauseChat';
import { applyPauseExit } from '../pauseFlow';
import { enableSystem } from '../runtime';
import { spendEmergency, spendMinutes } from '../spendMinutes';
import type { BlockedApp } from '../../domain/models';
import { setPauseAgentFetch } from '../../infrastructure/agent/pauseAgentApi';
import {
  DEFAULT_ANALYTICS,
  useAnalyticsStore,
} from '../../stores/analyticsStore';
import { usePauseStore } from '../../stores/pauseStore';
import { useSettingsStore } from '../../stores/settingsStore';

const app: BlockedApp = {
  id: 'ig',
  packageName: 'com.instagram.android',
  displayName: 'Instagram',
  enabled: true,
  priority: 1,
  sessionCostMinutes: 10,
};

const logEvent = jest.fn();

function sent() {
  return logEvent.mock.calls.map(([payload]) => payload);
}

beforeEach(() => {
  logEvent.mockReset();
  configureAnalyticsSink({
    logEvent,
    logScreenView: jest.fn(),
    setCollectionEnabled: jest.fn(),
    reset: jest.fn(),
    setPlan: jest.fn(),
  });
  useAnalyticsStore.setState({ ...DEFAULT_ANALYTICS, pending: [] });
  resumeAfterLock();
  setPauseAgentFetch(
    async () => ({ ok: true, status: 204, json: async () => ({}) } as Response),
  );
  usePauseStore.setState({ shortPause: null, history: [] });
  closePauseChat();
  mockGrantedMs = 600_000;
});

describe('activar el bloqueo', () => {
  it('registra «activó el bloqueo» solo al pasar de apagado a encendido', async () => {
    useSettingsStore.getState().patch({ systemEnabled: false });
    await enableSystem(true);
    await enableSystem(true);
    await enableSystem(false);
    expect(sent()).toEqual([{ name: 'block_enabled', params: {} }]);
  });
});

describe('canje de minutos', () => {
  it('desde Hoy y de emergencia, con su origen y sin la app ni la cantidad', async () => {
    await spendMinutes(app, 15);
    await spendEmergency(app);
    expect(sent()).toEqual([
      { name: 'minutes_redeemed', params: { origin: 'home' } },
      { name: 'minutes_redeemed', params: { origin: 'emergency' } },
    ]);
    expect(JSON.stringify(sent())).not.toContain('instagram');
  });

  it('si no se concedió tiempo no registra nada', async () => {
    mockGrantedMs = 0;
    await spendMinutes(app, 15);
    expect(sent()).toEqual([]);
  });
});

describe('resultado de la pausa', () => {
  it('registra la salida que pausa el sistema', async () => {
    useSettingsStore.getState().patch({ systemEnabled: true });
    await applyPauseExit('urgent');
    expect(sent()).toContainEqual({
      name: 'pause_outcome',
      params: { outcome: 'urgent' },
    });
  });

  it('registra la pausa corta con su duración', async () => {
    await choosePauseChatShortPause(10);
    expect(sent()).toContainEqual({
      name: 'pause_outcome',
      params: { outcome: 'short_pause_10' },
    });
  });

  it('registra la alternativa elegida sin pausar', () => {
    choosePauseChatAlternative('walk');
    expect(sent()).toEqual([
      { name: 'pause_outcome', params: { outcome: 'alternative_walk' } },
    ]);
  });
});
