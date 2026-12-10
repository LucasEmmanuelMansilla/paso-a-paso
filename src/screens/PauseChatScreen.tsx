import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import { View } from 'react-native';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { applyPauseExit } from '../application/pauseFlow';
import { AgentTermsModal } from '../components/AgentTermsModal';
import { ConfirmPauseSheet } from '../components/ConfirmPauseSheet';
import {
  KeyboardScrollView,
  useKeyboardScroll,
} from '../components/KeyboardScrollView';
import {
  AppText,
  Field,
  GhostButton,
  Muted,
  PrimaryButton,
  Screen,
  TextButton,
} from '../components/ui';
import { PAUSE_CHAT_MAX_CHARS } from '../domain/pauseFlow';
import { shortPauseEndWallMs } from '../domain/shortPause';
import { usePauseChat } from '../hooks/usePauseChat';
import { t } from '../i18n';
import { appClock } from '../infrastructure/native/clock';
import type { RootStackParamList } from '../navigation/RootNavigator';
import type { ChatMessage } from '../stores/pauseChatStore';
import { useAgentConsentStore } from '../stores/agentConsentStore';
import { usePauseStore } from '../stores/pauseStore';
import { makeStyles, radius, spacing } from '../theme';
import { clockPhrase } from './blockStatusCopy';

function reportLabel(message: ChatMessage): string {
  switch (message.report) {
    case 'sending':
      return t('pauseChat.reportSending');
    case 'sent':
      return t('pauseChat.reportSent');
    case 'failed':
      return t('pauseChat.reportFailed');
    default:
      return t('pauseChat.report');
  }
}

function Bubble({
  message,
  onReport,
}: {
  message: ChatMessage;
  onReport: () => void;
}) {
  const styles = useStyles();
  const agent = message.author === 'agent';
  return (
    <View
      style={[styles.bubble, agent ? styles.agent : styles.person]}
      accessible={!agent || !message.messageId}
      accessibilityLabel={`${
        agent ? t('pauseChat.agentLabel') : t('pauseChat.youLabel')
      }: ${message.text}`}
    >
      <AppText variant="body">{message.text}</AppText>
      {agent && message.messageId ? (
        <TextButton
          label={reportLabel(message)}
          tone="muted"
          disabled={message.report === 'sending' || message.report === 'sent'}
          onPress={onReport}
        />
      ) : null}
    </View>
  );
}

function Composer({
  canSend,
  onSend,
  messageCount,
}: {
  canSend: boolean;
  /** Devuelve false si el envío se detuvo (términos sin aceptar): el texto queda. */
  onSend: (text: string) => boolean;
  messageCount: number;
}) {
  const styles = useStyles();
  const keyboardScroll = useKeyboardScroll();
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const [text, setText] = useState('');

  // Cada mensaje nuevo deja visibles el campo y el último mensaje, también con el teclado abierto.
  useEffect(() => {
    keyboardScroll?.ensureVisible(anchorRef.current);
  }, [messageCount, keyboardScroll]);

  const trimmed = text.trim();
  const send = () => {
    if (!canSend || trimmed.length === 0) {
      return;
    }
    if (onSend(trimmed)) {
      setText('');
    }
  };

  return (
    <View ref={anchorRef} collapsable={false} style={styles.composer}>
      <Field
        value={text}
        onChangeText={setText}
        placeholder={t('pauseChat.placeholder')}
        accessibilityLabel={t('pauseChat.placeholder')}
        multiline
        maxLength={PAUSE_CHAT_MAX_CHARS}
        editable={canSend}
        onFocus={() => keyboardScroll?.ensureVisible(anchorRef.current)}
      />
      {text.length >= PAUSE_CHAT_MAX_CHARS ? (
        <Muted small>
          {t('pauseChat.tooLong', { max: PAUSE_CHAT_MAX_CHARS })}
        </Muted>
      ) : null}
      <PrimaryButton
        label={t('pauseChat.send')}
        disabled={!canSend || trimmed.length === 0}
        onPress={send}
      />
    </View>
  );
}

/** Conversación antes de pausar el sistema (RF-01 a RF-06, RF-13, RF-14). */
export function PauseChatScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'PauseChat'>>();
  const chat = usePauseChat(params.origin);
  const shortPause = usePauseStore(s => s.shortPause);
  const consent = useAgentConsentStore(s => s.consent);
  const setConsent = useAgentConsentStore(s => s.setConsent);
  const styles = useStyles();
  // Mensaje retenido hasta que se acepten los términos (permisos-en-contexto RF-04).
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  // Los términos se ocultan mientras se lee la política de privacidad desde ellos.
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const sendOrAskTerms = (text: string): boolean => {
    if (consent !== 'accepted') {
      setPendingText(text);
      return false;
    }
    chat.send(text).catch(() => undefined);
    return true;
  };

  const close = () => navigation.goBack();
  const lastAgentKey = [...chat.messages]
    .reverse()
    .find(m => m.author === 'agent')?.key;

  const finished = chat.phase === 'finished';
  const finishedCopy = (() => {
    if (chat.finishedBy === 'short_pause') {
      const end = shortPauseEndWallMs(shortPause, appClock);
      return {
        title: t('pauseChat.shortPausedTitle'),
        body: end
          ? t('pauseChat.shortPausedBody', { time: clockPhrase(end) })
          : '',
      };
    }
    if (chat.finishedBy === 'alternative') {
      return { title: t('pauseChat.alternativeTitle'), body: '' };
    }
    return {
      title: t('pauseChat.pausedTitle'),
      body: t('pauseChat.pausedBody'),
    };
  })();

  return (
    <Screen safeTop={false} safeBottom>
      <AgentTermsModal
        visible={pendingText != null && focused}
        onAccept={() => {
          const text = pendingText;
          setConsent('accepted');
          setPendingText(null);
          if (text) {
            chat.send(text).catch(() => undefined);
          }
        }}
        onDecline={() => {
          // Se guarda el rechazo; la próxima vez que envíe, vuelve a verlos.
          setConsent('declined');
          setPendingText(null);
          setConfirmVisible(true);
        }}
        onClose={() => setPendingText(null)}
        onOpenPrivacy={() => navigation.navigate('Privacy')}
      />
      <ConfirmPauseSheet
        visible={confirmVisible}
        onClose={() => {
          setConfirmVisible(false);
          close();
        }}
        onConfirm={() => {
          applyPauseExit('consent_declined').catch(() => undefined);
        }}
      />
      <KeyboardScrollView contentContainerStyle={styles.content}>
        {chat.messages.map(message => (
          <View
            key={message.key}
            accessibilityLiveRegion={
              message.key === lastAgentKey ? 'polite' : 'none'
            }
          >
            <Bubble
              message={message}
              onReport={() => chat.report(message.key)}
            />
          </View>
        ))}

        {chat.sending ? (
          <View accessibilityLiveRegion="polite">
            <Muted>{t('pauseChat.typing')}</Muted>
          </View>
        ) : null}

        {chat.phase === 'unavailable' ? (
          <View style={styles.notice} accessibilityLiveRegion="assertive">
            <AppText variant="subtitle">
              {t('pauseChat.unavailableTitle')}
            </AppText>
            <Muted>{t('pauseChat.unavailableBody')}</Muted>
            <PrimaryButton
              label={t('pauseChat.unavailableConfirm')}
              onPress={() => {
                chat.confirmUnavailable().catch(() => undefined);
              }}
            />
          </View>
        ) : null}

        {finished ? (
          <View style={styles.notice} accessibilityLiveRegion="polite">
            <AppText variant="subtitle">{finishedCopy.title}</AppText>
            {finishedCopy.body ? <Muted>{finishedCopy.body}</Muted> : null}
            <PrimaryButton label={t('common.done')} onPress={close} />
          </View>
        ) : null}

        {!finished && chat.suggestion === 'use_minutes' ? (
          <GhostButton
            label={t('pauseChat.useMinutes')}
            onPress={() => {
              chat.chooseAlternative('minutes');
              navigation.navigate('Tabs');
            }}
          />
        ) : null}
        {!finished && chat.suggestion === 'walk' ? (
          <GhostButton
            label={t('pauseChat.walk')}
            onPress={() => {
              chat.chooseAlternative('walk');
              close();
            }}
          />
        ) : null}
        {!finished && chat.suggestion === 'short_pause' ? (
          <View style={styles.choices}>
            <GhostButton
              label={t('pauseChat.shortPause5')}
              onPress={() => {
                chat.chooseShortPause(5).catch(() => undefined);
              }}
            />
            <GhostButton
              label={t('pauseChat.shortPause10')}
              onPress={() => {
                chat.chooseShortPause(10).catch(() => undefined);
              }}
            />
          </View>
        ) : null}

        {!finished && chat.limitReached ? (
          <Muted>{t('pauseChat.limitReached')}</Muted>
        ) : null}
        {!finished && !chat.limitReached ? (
          <Composer
            canSend={chat.canSend}
            onSend={sendOrAskTerms}
            messageCount={chat.messages.length}
          />
        ) : null}

        {chat.canPauseAnyway ? (
          <View style={styles.notice}>
            <Muted small>{t('pauseChat.pauseAnywayHint')}</Muted>
            <GhostButton
              label={t('pauseChat.pauseAnyway')}
              onPress={() => {
                chat.pauseAnyway().catch(() => undefined);
              }}
            />
          </View>
        ) : null}

        {!finished ? (
          <TextButton
            label={t('pauseChat.keepBlocking')}
            center
            onPress={close}
          />
        ) : null}
      </KeyboardScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  bubble: {
    maxWidth: '88%',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xxs,
  },
  agent: {
    alignSelf: 'flex-start',
    backgroundColor: c.surface,
  },
  person: {
    alignSelf: 'flex-end',
    backgroundColor: c.accentSoft,
  },
  notice: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  choices: {
    gap: spacing.sm,
  },
  composer: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
}));
