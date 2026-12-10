import React from 'react';
import { AppState, Linking, Text } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('react-native-svg', () => {
  const mockReact = require('react');
  const mockView = require('react-native').View;
  const make = () => (props: object) =>
    mockReact.createElement(mockView, props);
  return {
    __esModule: true,
    default: make(),
    Circle: make(),
    Line: make(),
    Path: make(),
    Rect: make(),
    Text: make(),
  };
});

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { out: () => undefined, cubic: undefined },
    FadeIn: { duration: () => undefined },
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => true,
    useSharedValue: (value: unknown) => ({ value }),
    withTiming: (value: unknown) => value,
  };
});

const mockNavigate = jest.fn();
let mockRouteParams: Record<string, unknown> | undefined;
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => {
  const mockReact = require('react');
  return {
    NavigationContext: mockReact.createContext({ navigate: () => undefined }),
    useNavigation: () => ({
      navigate: mockNavigate,
      goBack: mockGoBack,
      canGoBack: () => true,
    }),
    useRoute: () => ({ params: mockRouteParams }),
    useFocusEffect: (effect: () => void | (() => void)) =>
      mockReact.useEffect(() => effect(), [effect]),
  };
});

const mockPermissions = {
  activityRecognition: true,
  overlay: true,
  accessibility: true,
  notifications: true,
  exactAlarms: true,
  healthConnect: false,
  motion: true,
};

const mockEnableSystem = jest.fn(
  async (_enabled: boolean): Promise<string> => 'applied',
);

const mockRequestMotion = jest.fn(async (): Promise<string | null> => 'granted');

const mockInstalledApps = jest.fn(
  async (): Promise<{ packageName: string; displayName: string }[]> => [],
);

jest.mock('../../infrastructure/native/modules', () => ({
  nativeClock: {
    elapsedMs: async () => Date.now(),
    randomId: async () => '0f8fad5b-d9cb-469f-a165-70867728950e',
  },
  nativeActivity: undefined,
  nativeSchedule: undefined,
  nativeAppBlock: {
    getPermissionStatus: async () => ({ ...mockPermissions }),
    getInstalledApps: () => mockInstalledApps(),
    syncPolicy: async () => undefined,
    dismissLock: async () => undefined,
  },
  activityEvents: () => null,
  requestMotionPermission: () => mockRequestMotion(),
  syncNativePolicy: async () => undefined,
  isAndroid: true,
  isIOS: false,
}));

jest.mock('../../application/runtime', () => ({
  ...jest.requireActual('../../application/runtime'),
  bootstrap: async () => undefined,
  refreshActivity: async () => 0,
  pushNativePolicy: async () => undefined,
  enableSystem: (enabled: boolean) => mockEnableSystem(enabled),
  applySchedule: () => undefined,
}));

import { LockOverlay } from '../../lock/LockOverlay';
import {
  defaultWeekSchedule,
  DEFAULT_SCHEDULE,
  DEFAULT_SETTINGS,
} from '../../domain/defaults';
import { dayKeyFromWall } from '../../domain/clock';
import type { BlockedApp } from '../../domain/models';
import { useActivityStore } from '../../stores/activityStore';
import { useAppsStore } from '../../stores/appsStore';
import { useBillingStore } from '../../stores/billingStore';
import { useCreditsStore } from '../../stores/creditsStore';
import { useScheduleStore } from '../../stores/scheduleStore';
import { useSessionStore } from '../../stores/sessionStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useAgentConsentStore } from '../../stores/agentConsentStore';
import { usePauseStore } from '../../stores/pauseStore';
import { useActivationStore } from '../../stores/activationStore';
import { AppModal } from '../../components/ui';
import { appClock } from '../../infrastructure/native/clock';
import { ActivityScreen } from '../ActivityScreen';
import { AppPickerScreen } from '../AppPickerScreen';
import { resetInstalledAppsCache } from '../../application/installedApps';
import { BlockScreen } from '../BlockScreen';
import { ConversionScreen } from '../ConversionScreen';
import { HomeScreen } from '../HomeScreen';
import { LegalScreen } from '../LegalScreen';
import { PrivacyScreen } from '../PrivacyScreen';
import { UsageDataScreen } from '../UsageDataScreen';
import {
  DEFAULT_ANALYTICS,
  useAnalyticsStore,
} from '../../stores/analyticsStore';
import { PaywallScreen } from '../PaywallScreen';
import { PermissionsScreen } from '../PermissionsScreen';
import { ScheduleScreen } from '../ScheduleScreen';
import { SettingsScreen } from '../SettingsScreen';
import { SetupAppsScreen } from '../setup/SetupAppsScreen';
import { SetupConversionScreen } from '../setup/SetupConversionScreen';
import { SetupScheduleScreen } from '../setup/SetupScheduleScreen';
import { SetupWelcomeScreen } from '../setup/SetupWelcomeScreen';

const MINUTE = 60_000;
const today = dayKeyFromWall(Date.now());

function app(id: string, displayName: string, priority: number): BlockedApp {
  return {
    id,
    packageName: `com.${id}`,
    displayName,
    enabled: true,
    priority,
    sessionCostMinutes: 10,
  };
}

const mounted: ReactTestRenderer[] = [];

async function render(element: React.ReactElement): Promise<ReactTestRenderer> {
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(element);
  });
  mounted.push(tree);
  return tree;
}

function plain(node: unknown): string {
  if (node == null || typeof node === 'boolean') {
    return '';
  }
  return Array.isArray(node) ? node.map(plain).join('') : String(node);
}

/** Textos visibles, sin los de hojas cerradas. */
function texts(tree: ReactTestRenderer): string[] {
  return tree.root.findAllByType(Text).map(node => plain(node.props.children));
}

function press(tree: ReactTestRenderer, label: string) {
  const target = tree.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      (node.props.accessibilityLabel === label ||
        node
          .findAllByType(Text)
          .some(text => plain(text.props.children) === label)),
  );
  const last = target[target.length - 1];
  return act(async () => {
    last.props.onPress();
  });
}

/** Deja terminar las promesas encadenadas tras un toque. */
async function flush() {
  for (let i = 0; i < 10; i += 1) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

/** Pulsa la acción de la hoja abierta con ese título. */
function modalAction(tree: ReactTestRenderer, title: string) {
  const modal = tree.root
    .findAllByType(AppModal)
    .find(node => node.props.visible && node.props.title === title);
  if (!modal) {
    throw new Error(`No hay una hoja abierta con el título ${title}`);
  }
  return act(async () => {
    await modal.props.onAction();
  });
}

function setBalance(minutes: number) {
  useCreditsStore.setState(state => ({
    ledger: { ...state.ledger, dayKey: today, balanceMs: minutes * MINUTE },
  }));
}

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick', 'Date'] });
  jest
    .spyOn(AppState, 'addEventListener')
    .mockReturnValue({ remove: () => undefined } as never);
  Object.assign(mockPermissions, {
    accessibility: true,
    overlay: true,
    exactAlarms: true,
    activityRecognition: true,
    motion: true,
  });
  mockNavigate.mockClear();
  mockGoBack.mockClear();
  mockRouteParams = undefined;
  mockEnableSystem.mockClear();
  useActivationStore.getState().setPending(false);
  useAppsStore.setState({
    apps: [
      app('ig', 'Instagram', 1),
      app('tt', 'TikTok', 2),
      app('yt', 'YouTube', 3),
    ],
  });
  useSessionStore.setState({ sessions: [] });
  useBillingStore.setState({
    plusActive: false,
    productId: null,
    products: [],
    error: null,
  });
  useSettingsStore.setState({
    settings: { ...DEFAULT_SETTINGS, systemEnabled: true },
  });
  useScheduleStore.setState({
    schedule: {
      ...DEFAULT_SCHEDULE,
      enabled: true,
      days: defaultWeekSchedule().map(day => ({
        ...day,
        startMinutes: 0,
        endMinutes: null,
      })),
    },
  });
  useActivityStore.setState(state => ({
    error: null,
    history: [],
    today: { ...state.today, dayKey: today, steps: 4280 },
  }));
  setBalance(42);
});

afterEach(async () => {
  await act(async () => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Hoy', () => {
  it('dice el estado, los minutos, los pasos y qué hacer con cada app', async () => {
    const shown = texts(await render(<HomeScreen />));
    expect(shown).toEqual([
      'Bloqueo activo',
      'Hasta medianoche',
      'Pausar',
      '42',
      'min',
      '4280 de 6000 pasos',
      'I',
      'Instagram',
      'Usar',
      'T',
      'TikTok',
      'Usar',
      'Y',
      'YouTube',
      'Usar',
    ]);
  });

  it('al tocar Usar se eligen los minutos y la fila pasa a Quedan', async () => {
    const tree = await render(<HomeScreen />);
    await press(tree, 'Usar minutos en TikTok');
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Tienes 42 min', 'Usar 10 minutos']),
    );
    await press(tree, 'Un minuto más');
    await press(tree, 'Usar 11 minutos');
    const shown = texts(tree);
    expect(shown).toContain('Quedan 11 min');
    expect(shown).toContain('31');
    expect(shown).not.toContain('Tienes 42 min');
  });

  it('sin minutos no ofrece usarlos', async () => {
    setBalance(0);
    const shown = texts(await render(<HomeScreen />));
    expect(shown).toContain('Faltan 100 pasos para 1 minuto');
    expect(shown.filter(text => text === 'Bloqueada')).toHaveLength(3);
    expect(shown).not.toContain('Usar');
  });

  it('en pausa las apps están libres y se puede activar', async () => {
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, systemEnabled: false },
    });
    const shown = texts(await render(<HomeScreen />));
    expect(shown).toEqual(
      expect.arrayContaining(['Bloqueo en pausa', 'Activar']),
    );
    expect(shown.filter(text => text === 'Libre')).toHaveLength(3);
    expect(shown).not.toContain('Usar');
  });

  it('avisa si falta un permiso y lleva a activarlo', async () => {
    mockPermissions.accessibility = false;
    const tree = await render(<HomeScreen />);
    const shown = texts(tree);
    expect(shown).toEqual(
      expect.arrayContaining([
        'El bloqueo no funciona',
        'Falta activar Accesibilidad',
      ]),
    );
    expect(shown).not.toContain('Bloqueo activo');
    await press(tree, 'Activar');
    expect(mockNavigate).toHaveBeenCalledWith('Permissions');
  });

  it('Pausar abre la conversación y el bloqueo sigue activo', async () => {
    useAgentConsentStore.getState().setConsent('accepted');
    const tree = await render(<HomeScreen />);
    await press(tree, 'Pausar');
    expect(mockNavigate).toHaveBeenCalledWith('PauseChat', { origin: 'home' });
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
  });

  it('sin términos aceptados, Pausar abre igual el chat', async () => {
    useAgentConsentStore.getState().setConsent('unknown');
    const tree = await render(<HomeScreen />);
    await press(tree, 'Pausar');
    expect(mockNavigate).toHaveBeenCalledWith('PauseChat', { origin: 'home' });
  });

  it('al terminar la configuración, Hoy no muestra términos', async () => {
    useAgentConsentStore.getState().setConsent('unknown');
    const shown = texts(await render(<HomeScreen />));
    expect(shown).not.toContain('Antes de enviar tu mensaje');
    expect(shown).not.toContain('Acepto enviar estos datos');
  });

  it('sin Actividad física invita a activarla en lugar de mostrar los pasos', async () => {
    mockPermissions.activityRecognition = false;
    mockPermissions.motion = false;
    const tree = await render(<HomeScreen />);
    await flush();
    expect(texts(tree)).toContain('Activa Actividad física para contar tus pasos');
    await press(tree, 'Activa Actividad física para contar tus pasos');
    expect(mockNavigate).toHaveBeenCalledWith('Permissions');
  });

  it('con Actividad física muestra los pasos', async () => {
    const tree = await render(<HomeScreen />);
    await flush();
    expect(texts(tree)).not.toContain('Activa Actividad física para contar tus pasos');
  });

  it('Activar con permisos pendientes abre Permisos', async () => {
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, systemEnabled: false },
    });
    mockEnableSystem.mockResolvedValueOnce('needs_permissions');
    const tree = await render(<HomeScreen />);
    await press(tree, 'Activar');
    await flush();
    expect(mockEnableSystem).toHaveBeenCalledWith(true);
    expect(mockNavigate).toHaveBeenCalledWith('Permissions', { activate: true });
  });

  it('Activar con los tres permisos no abre Permisos', async () => {
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, systemEnabled: false },
    });
    const tree = await render(<HomeScreen />);
    await press(tree, 'Activar');
    await flush();
    expect(mockEnableSystem).toHaveBeenCalledWith(true);
    expect(mockNavigate).not.toHaveBeenCalledWith('Permissions', expect.anything());
  });

  it('en una pausa corta muestra cuándo vuelve y Activar la termina', async () => {
    usePauseStore.setState({
      history: [],
      shortPause: {
        startedAtWallMs: Date.now(),
        startedElapsedMs: appClock.elapsedMs(),
        durationMs: 5 * MINUTE,
      },
    });
    const tree = await render(<HomeScreen />);
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Pausa corta', 'Activar']),
    );
    await press(tree, 'Activar');
    expect(usePauseStore.getState().shortPause).toBeNull();
    expect(mockNavigate).not.toHaveBeenCalledWith(
      'PauseChat',
      expect.anything(),
    );
  });

  it('sin apps invita a elegirlas', async () => {
    useAppsStore.setState({ apps: [] });
    const tree = await render(<HomeScreen />);
    await press(tree, 'Elegir apps');
    expect(mockNavigate).toHaveBeenCalledWith('AppPicker');
  });
});

describe('Bloqueo', () => {
  it('muestra apps y horario en una pantalla', async () => {
    const tree = await render(<BlockScreen />);
    expect(texts(tree)).toEqual([
      'Bloqueo',
      'Apps',
      'I',
      'Instagram',
      'T',
      'TikTok',
      'Y',
      'YouTube',
      'Agregar apps',
      'Horario',
      'Todos los días',
      '00:00 a medianoche',
    ]);
    await press(tree, 'Todos los días');
    expect(mockNavigate).toHaveBeenCalledWith('Schedule');
  });

  it('el detalle permite quitar la app', async () => {
    const tree = await render(<BlockScreen />);
    await press(tree, 'TikTok');
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Minutos por uso', 'Quitar de la lista']),
    );
    await press(tree, 'Quitar de la lista');
    expect(useAppsStore.getState().apps.map(item => item.id)).toEqual([
      'ig',
      'yt',
    ]);
  });

  it('en Plus el detalle permite cambiar los minutos', async () => {
    useBillingStore.setState({
      plusActive: true,
      productId: 'paso_plus_yearly',
    });
    const tree = await render(<BlockScreen />);
    await press(tree, 'Instagram');
    await press(tree, 'Un minuto más');
    expect(useAppsStore.getState().apps[0].sessionCostMinutes).toBe(11);
  });

  it('el horario guarda y vuelve', async () => {
    const tree = await render(<ScheduleScreen />);
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Días', 'Horas', 'Guardar', 'Plus']),
    );
    await press(tree, 'Lunes');
    await press(tree, 'Guardar');
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('en Plus el horario muestra un día por fila', async () => {
    useBillingStore.setState({
      plusActive: true,
      productId: 'paso_plus_yearly',
    });
    const tree = await render(<ScheduleScreen />);
    expect(texts(tree)).not.toContain('Desde');
    await press(tree, 'Lunes');
    expect(texts(tree).filter(text => text === 'Desde')).toHaveLength(1);
  });
});

describe('Actividad', () => {
  it('Hoy muestra pasos y minutos', async () => {
    const shown = texts(await render(<ActivityScreen />));
    expect(shown).toEqual(
      expect.arrayContaining(['4280', 'de 6000 pasos', 'Ganados', 'Usados']),
    );
    expect(shown).not.toContain('Racha');
  });

  it('en gratis, Semana explica que es de Plus', async () => {
    const tree = await render(<ActivityScreen />);
    await press(tree, 'Semana');
    expect(texts(tree)).toContain(
      'Con Plus ves tu semana, tu racha y los días anteriores.',
    );
  });

  it('en Plus, Semana muestra racha y días', async () => {
    useBillingStore.setState({
      plusActive: true,
      productId: 'paso_plus_yearly',
    });
    const tree = await render(<ActivityScreen />);
    await press(tree, 'Semana');
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Racha', '1 día', 'Aún no hay días anteriores.']),
    );
  });
});

describe('Ajustes', () => {
  it('es una lista corta', async () => {
    mockPermissions.exactAlarms = false;
    expect(texts(await render(<SettingsScreen />))).toEqual([
      'Ajustes',
      'Bloqueo activado',
      'Pasos y minutos',
      'Permisos',
      'Falta 1',
      'Paso Plus',
      'Gratis',
      'Historial de pausas',
      'Privacidad del asistente',
      'Datos de uso',
      'Desbloqueo de emergencia',
      'Privacidad y términos',
    ]);
  });

  it('encender el bloqueo con permisos pendientes abre Permisos', async () => {
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, systemEnabled: false },
    });
    mockEnableSystem.mockResolvedValueOnce('needs_permissions');
    const tree = await render(<SettingsScreen />);
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Bloqueo activado' &&
        typeof node.props.onValueChange === 'function',
    )[0];
    await act(async () => {
      toggle.props.onValueChange(true);
    });
    await flush();
    expect(mockNavigate).toHaveBeenCalledWith('Permissions', { activate: true });
  });

  it('apagar el bloqueo abre la conversación y el interruptor sigue encendido', async () => {
    useAgentConsentStore.getState().setConsent('accepted');
    const tree = await render(<SettingsScreen />);
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Bloqueo activado' &&
        typeof node.props.onValueChange === 'function',
    )[0];
    await act(async () => {
      toggle.props.onValueChange(false);
    });
    expect(mockNavigate).toHaveBeenCalledWith('PauseChat', {
      origin: 'settings',
    });
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
  });

  it('durante una pausa corta, apagar el bloqueo también abre la conversación', async () => {
    useAgentConsentStore.getState().setConsent('accepted');
    usePauseStore.setState({
      history: [],
      shortPause: {
        startedAtWallMs: Date.now(),
        startedElapsedMs: appClock.elapsedMs(),
        durationMs: 5 * MINUTE,
      },
    });
    const tree = await render(<SettingsScreen />);
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Bloqueo activado' &&
        typeof node.props.onValueChange === 'function',
    )[0];
    await act(async () => {
      toggle.props.onValueChange(false);
    });
    expect(mockNavigate).toHaveBeenCalledWith('PauseChat', {
      origin: 'settings',
    });
  });

  it('sin permisos de bloqueo, apagar no abre la conversación', async () => {
    useAgentConsentStore.getState().setConsent('accepted');
    mockPermissions.accessibility = false;
    const tree = await render(<SettingsScreen />);
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Bloqueo activado' &&
        typeof node.props.onValueChange === 'function',
    )[0];
    await act(async () => {
      toggle.props.onValueChange(false);
    });
    expect(mockNavigate).not.toHaveBeenCalledWith(
      'PauseChat',
      expect.anything(),
    );
  });

  it('la emergencia libera la app elegida y lo confirma', async () => {
    setBalance(4);
    const tree = await render(<SettingsScreen />);
    await press(tree, 'Desbloqueo de emergencia');
    await press(tree, 'Desbloquear Instagram 15 minutos');
    expect(texts(tree)).toContain('Instagram está libre 15 minutos');
    expect(useSessionStore.getState().sessions[0].appId).toBe('ig');
    expect(useCreditsStore.getState().ledger.balanceMs).toBe(0);
  });

  it('Pasos y minutos guarda de una vez', async () => {
    const tree = await render(<ConversionScreen />);
    expect(texts(tree)).toContain('Con 6000 pasos al día ganas 60 min.');
    expect(texts(tree)).not.toContain('Metros por minuto');
    await press(tree, '200');
    expect(texts(tree)).toContain('Con 6000 pasos al día ganas 30 min.');
    await press(tree, 'Guardar');
    expect(
      useSettingsStore.getState().settings.conversion.stepsPerCreditMinute,
    ).toBe(200);
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('las opciones avanzadas se abren al tocarlas', async () => {
    const tree = await render(<ConversionScreen />);
    await press(tree, 'Opciones avanzadas');
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Metros por minuto', 'Sumar pasos y distancia']),
    );
  });

  it('Permisos marca lo que falta', async () => {
    mockPermissions.overlay = false;
    const shown = texts(await render(<PermissionsScreen />));
    expect(shown.filter(text => text === 'Activar')).toHaveLength(1);
  });

  it('Permisos lleva a los ajustes de la app si Actividad física está rechazada del todo', async () => {
    mockPermissions.activityRecognition = false;
    mockPermissions.motion = false;
    mockRequestMotion.mockResolvedValueOnce('blocked');
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    const tree = await render(<PermissionsScreen />);
    expect(texts(tree)).toContain('Sin él no hay pasos ni minutos.');
    await press(tree, 'Activar Actividad física');
    await modalAction(tree, 'Actividad física');
    await modalAction(tree, 'Actividad física está desactivada');
    expect(openSettings).toHaveBeenCalled();
    openSettings.mockRestore();
  });

  it('Activar Mostrar sobre otras apps explica antes para qué sirve', async () => {
    mockPermissions.overlay = false;
    const tree = await render(<PermissionsScreen />);
    await press(tree, 'Activar Mostrar sobre otras apps');
    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Muestra la pantalla de bloqueo sobre las apps que bloqueaste. En Ajustes, busca Paso a Paso y activa el interruptor.',
        'Abrir ajustes',
      ]),
    );
  });

  it('Activar Accesibilidad muestra su explicación con la casilla antes de Ajustes', async () => {
    mockPermissions.accessibility = false;
    const tree = await render(<PermissionsScreen />);
    await press(tree, 'Activar Accesibilidad');
    const shown = texts(tree);
    expect(shown).toContain('Para qué se usa');
    expect(shown).toContain(
      'He leído esta explicación y acepto el uso del servicio de accesibilidad.',
    );
    expect(
      shown.some(text =>
        text.includes('se procesan únicamente de forma local en tu dispositivo'),
      ),
    ).toBe(true);
    ['Qué datos se usan', 'Qué no hace', 'Con quién se comparte'].forEach(title =>
      expect(shown).not.toContain(title),
    );
  });

  it('salir de Permisos olvida la intención de activar', async () => {
    useActivationStore.getState().setPending(true);
    const tree = await render(<PermissionsScreen />);
    await act(async () => {
      tree.unmount();
    });
    expect(useActivationStore.getState().pending).toBe(false);
  });

  it('desde Activar, al encenderse el bloqueo Permisos vuelve atrás', async () => {
    mockRouteParams = { activate: true };
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, systemEnabled: true },
    });
    await render(<PermissionsScreen />);
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('Permisos ya no pide Acceso de uso', async () => {
    const shown = texts(await render(<PermissionsScreen />));
    expect(shown).not.toContain('Acceso de uso');
    expect(shown).toEqual(expect.arrayContaining(['Accesibilidad', 'Mostrar sobre otras apps']));
  });

  it('Privacidad y términos lleva a los dos documentos', async () => {
    const tree = await render(<LegalScreen />);
    await press(tree, 'Términos de uso');
    expect(mockNavigate).toHaveBeenCalledWith('Terms');
  });

  it('Paso Plus dice qué incluye', async () => {
    const shown = texts(await render(<PaywallScreen />));
    expect(shown).toEqual(
      expect.arrayContaining(['Sin límites', 'Apps ilimitadas', 'Anual']),
    );
  });
});

describe('Datos de uso', () => {
  beforeEach(() => {
    useAnalyticsStore.setState({ ...DEFAULT_ANALYTICS, pending: [] });
  });

  it('dice qué se mide y qué nunca se mide', async () => {
    const shown = texts(await render(<UsageDataScreen />));
    expect(shown).toEqual(
      expect.arrayContaining([
        'Compartir datos de uso',
        'Qué se mide',
        'Qué nunca se mide',
      ]),
    );
  });

  it('apagar el interruptor deja de enviar y se conserva', async () => {
    const tree = await render(<UsageDataScreen />);
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Compartir datos de uso' &&
        typeof node.props.onValueChange === 'function',
    )[0];
    await act(async () => {
      toggle.props.onValueChange(false);
    });
    expect(useAnalyticsStore.getState().enabled).toBe(false);
    expect(texts(tree)).toContain(
      'No se envía nada. Si lo vuelves a activar, se empieza de cero.',
    );
  });

  it('la política de privacidad nombra a Google Analytics para Firebase', async () => {
    const shown = texts(await render(<PrivacyScreen />)).join(' ');
    expect(shown).toContain('Datos de uso');
    expect(shown).toContain('Google Analytics para Firebase');
    expect(shown).toContain('14 meses');
  });
});

describe('Configuración inicial', () => {
  it.each([
    [
      'bienvenida',
      <SetupWelcomeScreen />,
      'Camina y gana tiempo para tus apps',
    ],
    ['apps', <SetupAppsScreen />, '3 de 3 elegidas'],
    ['horario', <SetupScheduleScreen />, '¿Cuándo se bloquean?'],
    ['pasos', <SetupConversionScreen />, 'Con 6000 pasos al día ganas 60 min.'],
    ['elegir apps', <AppPickerScreen />, '3 de 3 elegidas'],
  ])('%s se muestra', async (_name, element, expected) => {
    expect(texts(await render(element))).toContain(expected);
  });

  it('Elegir apps muestra las apps del teléfono y al volver no espera a cargarlas', async () => {
    const chrome = { packageName: 'com.android.chrome', displayName: 'Chrome' };
    mockInstalledApps.mockResolvedValueOnce([chrome]);
    const first = await render(<AppPickerScreen />);
    expect(texts(first)).toEqual(
      expect.arrayContaining(['Instagram', 'Chrome']),
    );

    let resolveSecond!: (list: (typeof chrome)[]) => void;
    mockInstalledApps.mockReturnValueOnce(
      new Promise(resolve => {
        resolveSecond = resolve;
      }),
    );
    const second = await render(<AppPickerScreen />);
    expect(texts(second)).toContain('Chrome');
    await act(async () => resolveSecond([chrome]));
    resetInstalledAppsCache();
  });
});

describe('Pantalla de bloqueo', () => {
  it('con minutos, se eligen y se usan', async () => {
    const shown = texts(
      await render(<LockOverlay packageName="com.ig" appName="Instagram" />),
    );
    expect(shown).toEqual([
      'I',
      'Instagram está bloqueada',
      '42',
      'min',
      '10',
      'minutos',
      'Usar 10 minutos',
      'Salir',
    ]);
  });

  it('sin minutos, dice cuánto falta caminar', async () => {
    setBalance(0);
    const shown = texts(
      await render(<LockOverlay packageName="com.ig" appName="Instagram" />),
    );
    expect(shown).toEqual([
      'I',
      'Instagram está bloqueada',
      '0',
      'min',
      'Faltan 100 pasos para 1 minuto',
      'Salir y caminar',
      'Abrir Paso a Paso',
    ]);
  });
});
