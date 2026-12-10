import { getAnalytics } from '@react-native-firebase/analytics';
import { createFirebaseSink } from '../analytics/firebaseAnalytics';

const firebase = getAnalytics() as unknown as Record<string, jest.Mock>;

beforeEach(() => {
  for (const fn of Object.values(firebase)) {
    fn.mockReset();
    fn.mockImplementation(async () => undefined);
  }
});

describe('wrapper de Firebase', () => {
  it('en Android envía cada llamada al SDK', () => {
    const sink = createFirebaseSink('android');
    sink.logEvent({ name: 'minutes_redeemed', params: { origin: 'home' } });
    sink.logScreenView('home');
    sink.setCollectionEnabled(false);
    sink.reset();
    sink.setPlan('plus');

    expect(firebase.logEvent).toHaveBeenCalledWith('minutes_redeemed', {
      origin: 'home',
    });
    expect(firebase.logScreenView).toHaveBeenCalledWith({
      screen_name: 'home',
      screen_class: 'home',
    });
    expect(firebase.setAnalyticsCollectionEnabled).toHaveBeenCalledWith(false);
    expect(firebase.resetAnalyticsData).toHaveBeenCalled();
    expect(firebase.setUserProperty).toHaveBeenCalledWith('plan', 'plus');
  });

  it('fuera de Android no llama al SDK (D-05)', () => {
    const sink = createFirebaseSink('ios');
    sink.logEvent({ name: 'setup_complete', params: {} });
    sink.logScreenView('home');
    sink.setCollectionEnabled(true);
    sink.reset();
    sink.setPlan('free');
    for (const fn of Object.values(firebase)) {
      expect(fn).not.toHaveBeenCalled();
    }
  });

  it('un error del SDK, síncrono o asíncrono, no llega a quien llama (RF-07)', async () => {
    const warn = jest
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined);
    firebase.logEvent.mockImplementation(() => {
      throw new Error('sin módulo nativo');
    });
    firebase.logScreenView.mockImplementation(async () => {
      throw new Error('sin red');
    });
    const sink = createFirebaseSink('android');

    expect(() =>
      sink.logEvent({ name: 'setup_complete', params: {} }),
    ).not.toThrow();
    expect(() => sink.logScreenView('home')).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('no ofrece ninguna forma de enviar un id de usuario (RF-05)', () => {
    const sink = createFirebaseSink('android');
    expect(Object.keys(sink).sort()).toEqual(
      [
        'logEvent',
        'logScreenView',
        'reset',
        'setCollectionEnabled',
        'setPlan',
      ].sort(),
    );
    expect(firebase.setUserId).toBeUndefined();
  });
});
