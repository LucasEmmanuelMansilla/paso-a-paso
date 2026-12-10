import React from 'react';
import { Text, TextInput } from 'react-native';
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
const mockGoBack = jest.fn();
const mockReplace = jest.fn();
let mockParams: Record<string, unknown> = { origin: 'home' };

jest.mock('@react-navigation/native', () => {
  const mockReact = require('react');
  return {
    useNavigation: () => ({
      navigate: mockNavigate,
      goBack: mockGoBack,
      replace: mockReplace,
    }),
    useRoute: () => ({ params: mockParams }),
    useFocusEffect: (effect: () => void | (() => void)) =>
      mockReact.useEffect(() => effect(), [effect]),
  };
});

const mockSync = jest.fn(async (_policy: unknown) => undefined);

jest.mock('../../infrastructure/native/modules', () => ({
  nativeClock: {
    elapsedMs: async () => 5_000_000,
    randomId: async () => '16fd2706-8baf-433b-82eb-8c7fada847da',
  },
  nativeActivity: undefined,
  nativeAppBlock: undefined,
  nativeSchedule: undefined,
  activityEvents: () => null,
  syncNativePolicy: (policy: unknown) => mockSync(policy),
  isAndroid: true,
  isIOS: false,
}));

import { setPauseAgentFetch } from '../../infrastructure/agent/pauseAgentApi';
import { useAgentConsentStore } from '../../stores/agentConsentStore';
import { usePauseChatStore } from '../../stores/pauseChatStore';
import { usePauseStore } from '../../stores/pauseStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { AgentPrivacyScreen } from '../AgentPrivacyScreen';
import { PauseChatScreen } from '../PauseChatScreen';
import { PauseHistoryScreen } from '../PauseHistoryScreen';

const mounted: ReactTestRenderer[] = [];
let replies: Array<() => Promise<unknown>> = [];
let agentCalls = 0;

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

function texts(tree: ReactTestRenderer): string[] {
  return tree.root.findAllByType(Text).map(node => plain(node.props.children));
}

function pressable(tree: ReactTestRenderer, label: string) {
  const target = tree.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      (node.props.accessibilityLabel === label ||
        node
          .findAllByType(Text)
          .some(text => plain(text.props.children) === label)),
  );
  return target[target.length - 1];
}

function press(tree: ReactTestRenderer, label: string) {
  const target = pressable(tree, label);
  return act(async () => {
    target.props.onPress();
  });
}

async function type(tree: ReactTestRenderer, text: string) {
  const input = tree.root.findByType(TextInput);
  await act(async () => {
    input.props.onChangeText(text);
  });
}

async function sendMessage(tree: ReactTestRenderer, text: string) {
  await type(tree, text);
  await press(tree, 'Enviar');
}

function agentSays(
  reply: string,
  urgent = false,
  suggestion: string | null = null,
) {
  const id = replies.length;
  replies.push(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      messageId: `11111111-1111-4111-8111-00000000000${id}`,
      reply,
      urgent,
      suggestion,
    }),
  }));
}

function two(value: number): string {
  return String(value).padStart(2, '0');
}

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick', 'Date'] });
  replies = [];
  mockNavigate.mockClear();
  mockGoBack.mockClear();
  mockReplace.mockClear();
  mockParams = { origin: 'home' };
  agentCalls = 0;
  setPauseAgentFetch(async () => {
    agentCalls += 1;
    const next = replies.shift();
    if (!next) {
      return { ok: true, status: 204, json: async () => ({}) } as Response;
    }
    return (await next()) as Response;
  });
  useSettingsStore.getState().patch({ systemEnabled: true });
  useAgentConsentStore.getState().setConsent('accepted');
  usePauseStore.setState({ shortPause: null, history: [] });
  usePauseChatStore.getState().reset();
});

afterEach(async () => {
  await act(async () => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  jest.useRealTimers();
});

describe('Conversación antes de pausar', () => {
  it('abre con una pregunta y no deja enviar un mensaje vacío', async () => {
    const tree = await render(<PauseChatScreen />);
    expect(texts(tree)).toContain('¿Qué te lleva a querer pausar el bloqueo?');
    expect(pressable(tree, 'Enviar').props.disabled).toBe(true);
    await type(tree, '   ');
    expect(pressable(tree, 'Enviar').props.disabled).toBe(true);
  });

  it('"pausar igual" aparece solo tras la tercera respuesta y cierra el campo', async () => {
    const tree = await render(<PauseChatScreen />);
    agentSays('¿Seguro?');
    await sendMessage(tree, 'me aburro');
    agentSays('¿Y si caminas un poco?', false, 'walk');
    await sendMessage(tree, 'no quiero');
    expect(texts(tree)).not.toContain('Pausar igual');
    agentSays('Entiendo.');
    await sendMessage(tree, 'igual quiero');
    const shown = texts(tree);
    expect(shown).toContain('Pausar igual');
    expect(shown).toContain('Ya respondiste 3 veces. Elige qué hacer.');
    expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
    await press(tree, 'Pausar igual');
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
    expect(texts(tree)).toContain('Bloqueo en pausa');
  });

  it('ante una urgencia pausa sin más preguntas y lo confirma', async () => {
    const tree = await render(<PauseChatScreen />);
    agentSays('Entendido, lo pauso ya.', true);
    await sendMessage(tree, 'Mi papá está en el hospital');
    await act(async () => undefined);
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
    expect(texts(tree)).toContain('Bloqueo en pausa');
  });

  it('sin conexión avisa y pausa al confirmar una vez', async () => {
    const tree = await render(<PauseChatScreen />);
    replies.push(async () => {
      throw new TypeError('Network request failed');
    });
    await sendMessage(tree, 'hola');
    expect(texts(tree)).toContain('El asistente no está disponible');
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
    await press(tree, 'Pausar el bloqueo');
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
  });

  it('la pausa corta ofrece 5 o 10 minutos y deja el bloqueo activo', async () => {
    const tree = await render(<PauseChatScreen />);
    agentSays('¿Te sirve una pausa corta?', false, 'short_pause');
    await sendMessage(tree, 'necesito mirar algo rápido');
    await press(tree, 'Pausa de 10 minutos');
    expect(usePauseStore.getState().shortPause?.durationMs).toBe(10 * 60_000);
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
    expect(texts(tree)).toContain('Pausa corta');
  });

  it('cerrar la conversación no pausa', async () => {
    const tree = await render(<PauseChatScreen />);
    await press(tree, 'Mantener el bloqueo');
    expect(mockGoBack).toHaveBeenCalled();
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
  });

  it('cada respuesta del agente se puede denunciar', async () => {
    const tree = await render(<PauseChatScreen />);
    agentSays('respuesta rara');
    await sendMessage(tree, 'hola');
    await press(tree, 'Denunciar respuesta');
    expect(texts(tree)).toContain('Denuncia enviada');
  });
});

describe('Términos de los datos al enviar', () => {
  async function settle() {
    for (let i = 0; i < 10; i += 1) {
      await act(async () => {
        await Promise.resolve();
      });
    }
  }

  it('sin aceptarlos, enviar muestra los términos y no envía nada', async () => {
    useAgentConsentStore.getState().setConsent('unknown');
    const tree = await render(<PauseChatScreen />);
    await sendMessage(tree, 'me aburro');
    await settle();
    const shown = texts(tree);
    expect(shown).toEqual(
      expect.arrayContaining([
        'Antes de enviar tu mensaje',
        'Para responderte, enviamos',
        'Acepto enviar estos datos',
      ]),
    );
    expect(shown.some(text => text.includes('3 respuestas'))).toBe(false);
    expect(agentCalls).toBe(0);
    expect(tree.root.findByType(TextInput).props.value).toBe('me aburro');
  });

  it('al aceptarlos se envía el mensaje retenido', async () => {
    useAgentConsentStore.getState().setConsent('unknown');
    const tree = await render(<PauseChatScreen />);
    await sendMessage(tree, 'me aburro');
    expect(pressable(tree, 'Aceptar y enviar').props.disabled).toBe(true);
    agentSays('¿Seguro?');
    await press(tree, 'Acepto enviar estos datos');
    await press(tree, 'Aceptar y enviar');
    await settle();
    expect(useAgentConsentStore.getState().consent).toBe('accepted');
    expect(agentCalls).toBe(1);
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['me aburro', '¿Seguro?']),
    );
  });

  it('si no los acepta, pausa tras confirmar y la próxima vez los vuelve a pedir', async () => {
    useAgentConsentStore.getState().setConsent('unknown');
    const tree = await render(<PauseChatScreen />);
    await sendMessage(tree, 'me aburro');
    await press(tree, 'No acepto');
    expect(useAgentConsentStore.getState().consent).toBe('declined');
    await press(tree, 'Pausar el bloqueo');
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
    expect(usePauseStore.getState().history[0].outcome).toBe(
      'consent_declined',
    );
    expect(agentCalls).toBe(0);

    useSettingsStore.getState().patch({ systemEnabled: true });
    const again = await render(<PauseChatScreen />);
    await sendMessage(again, 'otra vez');
    await settle();
    expect(texts(again)).toContain('Antes de enviar tu mensaje');
    expect(agentCalls).toBe(0);
  });
});

describe('Privacidad del asistente', () => {
  it('borra las conversaciones y lo confirma', async () => {
    replies.push(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ deleted: 2 }),
    }));
    const tree = await render(<AgentPrivacyScreen />);
    await press(tree, 'Borrar mis conversaciones');
    await press(tree, 'Borrar');
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(texts(tree)).toContain('Borramos 2 conversaciones.');
  });

  it('sin conexión avisa que no se pudo borrar', async () => {
    replies.push(async () => {
      throw new TypeError('Network request failed');
    });
    const tree = await render(<AgentPrivacyScreen />);
    await press(tree, 'Borrar mis conversaciones');
    await press(tree, 'Borrar');
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(texts(tree)).toContain(
      'No se pudieron borrar. Revisa tu conexión e inténtalo de nuevo.',
    );
  });

  it('retirar la aceptación vuelve a pausar con solo confirmar', async () => {
    const tree = await render(<AgentPrivacyScreen />);
    const toggle = tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Usar el asistente antes de pausar' &&
        typeof node.props.onValueChange === 'function',
    )[0];
    await act(async () => {
      toggle.props.onValueChange(false);
    });
    expect(useAgentConsentStore.getState().consent).toBe('declined');
  });
});

describe('Historial de pausas', () => {
  it('muestra fecha, hora y resultado, sin mensajes', async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    yesterday.setHours(14, 5, 0, 0);
    usePauseStore.setState({
      shortPause: null,
      history: [{ atWallMs: yesterday.getTime(), outcome: 'urgent' }],
    });
    const shown = texts(await render(<PauseHistoryScreen />));
    const date = `${two(yesterday.getDate())}/${two(
      yesterday.getMonth() + 1,
    )}/${yesterday.getFullYear()}`;
    expect(shown).toEqual(
      expect.arrayContaining(['Urgencia', `${date}, 14:05`]),
    );
  });

  it('sin pausas lo dice', async () => {
    const shown = texts(await render(<PauseHistoryScreen />));
    expect(shown).toContain('Todavía no pausaste el bloqueo.');
  });
});
