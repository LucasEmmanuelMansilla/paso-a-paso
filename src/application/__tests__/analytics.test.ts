import {
  configureAnalyticsSink,
  createScreenTracker,
  trackFirstMinutes,
  trackSetupStep,
  resumeAfterLock,
  setAnalyticsEnabled,
  suspendForLock,
  syncAnalyticsCollection,
  track,
  trackPlan,
  trackScreen,
} from '../analytics';
import type { AnalyticsSink } from '../../infrastructure/analytics/firebaseAnalytics';
import {
  configurePersistence,
  createMemoryStore,
} from '../../infrastructure/persistence';
import {
  DEFAULT_ANALYTICS,
  useAnalyticsStore,
} from '../../stores/analyticsStore';

function fakeSink() {
  return {
    logEvent: jest.fn(),
    logScreenView: jest.fn(),
    setCollectionEnabled: jest.fn(),
    reset: jest.fn(),
    setPlan: jest.fn(),
  } satisfies AnalyticsSink;
}

let sink: ReturnType<typeof fakeSink>;

beforeEach(() => {
  configurePersistence(createMemoryStore());
  useAnalyticsStore.setState({ ...DEFAULT_ANALYTICS, pending: [] });
  sink = fakeSink();
  configureAnalyticsSink(sink);
  resumeAfterLock();
});

describe('track', () => {
  it('envía un hito válido con sus parámetros', () => {
    track({ name: 'minutes_redeemed', origin: 'home' });
    expect(sink.logEvent).toHaveBeenCalledWith({
      name: 'minutes_redeemed',
      params: { origin: 'home' },
    });
  });

  it('con la analítica apagada no envía nada', () => {
    useAnalyticsStore.getState().setEnabled(false);
    track({ name: 'block_enabled' });
    trackScreen('home');
    trackPlan(true);
    expect(sink.logEvent).not.toHaveBeenCalled();
    expect(sink.logScreenView).not.toHaveBeenCalled();
    expect(sink.setPlan).not.toHaveBeenCalled();
  });

  it('descarta un hito que no pasa el catálogo, sin lanzar', () => {
    const invalid = {
      name: 'minutes_redeemed',
      origin: 'com.instagram.android',
    };
    expect(() => track(invalid as never)).not.toThrow();
    expect(sink.logEvent).not.toHaveBeenCalled();
  });
});

describe('pantallas', () => {
  it('registra la vista de una pantalla conocida y omite las nulas', () => {
    trackScreen('settings');
    trackScreen(null);
    expect(sink.logScreenView).toHaveBeenCalledTimes(1);
    expect(sink.logScreenView).toHaveBeenCalledWith('settings');
  });
});

describe('pantalla de bloqueo (RF-10, CA-13)', () => {
  it('mientras se muestra, los hitos se guardan y no se envía nada', () => {
    suspendForLock();
    track({ name: 'minutes_redeemed', origin: 'lock' });
    trackScreen('home');
    expect(sink.logEvent).not.toHaveBeenCalled();
    expect(sink.logScreenView).not.toHaveBeenCalled();
    expect(useAnalyticsStore.getState().pending).toEqual([
      { name: 'minutes_redeemed', origin: 'lock' },
    ]);
  });

  it('al volver a la app se envían una sola vez y la cola queda vacía', () => {
    suspendForLock();
    track({ name: 'minutes_redeemed', origin: 'lock' });
    track({ name: 'first_minutes_earned' });
    resumeAfterLock();
    resumeAfterLock();
    expect(sink.logEvent.mock.calls).toEqual([
      [{ name: 'minutes_redeemed', params: { origin: 'lock' } }],
      [{ name: 'first_minutes_earned', params: {} }],
    ]);
    expect(useAnalyticsStore.getState().pending).toEqual([]);
  });

  it('si se apagó mientras tanto, la cola se descarta', () => {
    suspendForLock();
    track({ name: 'minutes_redeemed', origin: 'lock' });
    useAnalyticsStore.getState().setEnabled(false);
    resumeAfterLock();
    expect(sink.logEvent).not.toHaveBeenCalled();
    expect(useAnalyticsStore.getState().pending).toEqual([]);
  });
});

describe('interruptor (RF-06, CA-11)', () => {
  it('apagar detiene la recogida, borra los datos locales y vacía la cola', () => {
    useAnalyticsStore.getState().enqueue({ name: 'block_enabled' });

    setAnalyticsEnabled(false);

    expect(useAnalyticsStore.getState().enabled).toBe(false);
    expect(useAnalyticsStore.getState().pending).toEqual([]);
    expect(sink.setCollectionEnabled).toHaveBeenLastCalledWith(false);
    expect(sink.reset).toHaveBeenCalledTimes(1);
  });

  it('encender vuelve a medir sin reenviar nada de antes', () => {
    setAnalyticsEnabled(false);
    setAnalyticsEnabled(true);
    expect(useAnalyticsStore.getState().enabled).toBe(true);
    expect(sink.setCollectionEnabled).toHaveBeenLastCalledWith(true);
    expect(sink.logEvent).not.toHaveBeenCalled();
  });

  it('al arrancar aplica el valor guardado', () => {
    useAnalyticsStore.getState().setEnabled(false);
    syncAnalyticsCollection();
    expect(sink.setCollectionEnabled).toHaveBeenLastCalledWith(false);
    useAnalyticsStore.getState().setEnabled(true);
    syncAnalyticsCollection();
    expect(sink.setCollectionEnabled).toHaveBeenLastCalledWith(true);
  });
});

describe('plan', () => {
  it('envía el plan como propiedad, sin identificadores', () => {
    trackPlan(false);
    trackPlan(true);
    expect(sink.setPlan.mock.calls).toEqual([['free'], ['plus']]);
  });
});

describe('pantallas del navegador (CA-01)', () => {
  it('registra cada cambio de ruta una sola vez y omite rutas desconocidas', () => {
    const trackRoute = createScreenTracker();
    trackRoute('Hoy');
    trackRoute('Hoy');
    trackRoute('LockOverlay');
    trackRoute('Ajustes');
    trackRoute(undefined);
    expect(sink.logScreenView.mock.calls).toEqual([['home'], ['settings']]);
  });
});

describe('pasos de la configuración (CA-02)', () => {
  it('una instalación nueva registra cada pantalla y cada hito, en orden', () => {
    trackSetupStep(undefined, 'welcome');
    trackSetupStep('welcome', 'apps');
    trackSetupStep('apps', 'schedule');
    trackSetupStep('schedule', 'conversion');
    trackSetupStep('conversion', null);
    expect(sink.logScreenView.mock.calls).toEqual([
      ['setup_welcome'],
      ['setup_apps'],
      ['setup_schedule'],
      ['setup_conversion'],
    ]);
    expect(sink.logEvent.mock.calls.map(([payload]) => payload)).toEqual([
      { name: 'setup_start', params: {} },
      { name: 'setup_step_complete', params: { step: 'apps' } },
      { name: 'setup_step_complete', params: { step: 'schedule' } },
      { name: 'setup_step_complete', params: { step: 'conversion' } },
      { name: 'setup_complete', params: {} },
    ]);
  });

  it('una instalación ya configurada no registra nada al abrir', () => {
    trackSetupStep(undefined, null);
    expect(sink.logScreenView).not.toHaveBeenCalled();
    expect(sink.logEvent).not.toHaveBeenCalled();
  });
});

describe('primeros minutos', () => {
  it('se registran una sola vez y solo cuando se acreditó tiempo', () => {
    trackFirstMinutes(0);
    trackFirstMinutes(60_000);
    trackFirstMinutes(120_000);
    expect(sink.logEvent.mock.calls).toEqual([
      [{ name: 'first_minutes_earned', params: {} }],
    ]);
    expect(useAnalyticsStore.getState().firstMinutesLogged).toBe(true);
  });
});
