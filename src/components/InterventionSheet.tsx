import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChatComposer } from './AgentChat/ChatComposer';
import { ChatSheet } from './AgentChat/ChatSheet';
import { ChatThread } from './AgentChat/ChatThread';
import { useKeyboardInset } from './AgentChat/useKeyboardInset';
import { Chip, Title } from './ui';
import { useInterventionSession } from '../hooks/useInterventionSession';
import {
  PAUSE_DURATION_PRESETS,
  blockedOutcomeForSkip,
  disableOutcomeForSkip,
  type InterventionOutcome,
  type InterventionTrigger,
} from '../domain/intervention';
import { isTemporaryPauseActive } from '../domain/schedule';
import { t } from '../i18n';
import { colors, radius, spacing, type } from '../theme';
import { appClock } from '../infrastructure/native/clock';
import { useScheduleStore } from '../stores/scheduleStore';

function ShortcutChip({
  label,
  tone = 'muted',
  onPress,
}: {
  label: string;
  tone?: 'muted' | 'accent' | 'warn';
  onPress: () => void;
}) {
  const palette = {
    muted: { bg: colors.cardHigh, fg: colors.muted, border: colors.line },
    accent: { bg: colors.accentSoft, fg: colors.accent, border: colors.accent },
    warn: { bg: '#3A2A14', fg: colors.warn, border: colors.warn },
  }[tone];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.shortcut,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        pressed ? styles.shortcutPressed : null,
      ]}>
      <Text style={[styles.shortcutLabel, { color: palette.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function InterventionSheet({
  visible,
  trigger,
  appName,
  onFinished,
}: {
  visible: boolean;
  trigger: InterventionTrigger;
  appName?: string;
  onFinished: (outcome: InterventionOutcome, pauseMinutes?: number) => void;
}) {
  const keyboardInset = useKeyboardInset();
  const session = useInterventionSession({ visible, trigger, appName });
  const disable = trigger === 'disable_system_attempt';
  const schedule = useScheduleStore(s => s.schedule);
  const pauseAlreadyActive = disable && isTemporaryPauseActive(schedule, appClock);
  const settled = useRef(false);

  useEffect(() => {
    if (visible) {
      settled.current = false;
    }
  }, [visible]);

  const finish = (outcome: InterventionOutcome, pauseMinutes?: number) => {
    if (settled.current) {
      return;
    }
    settled.current = true;
    session.finish(outcome);
    onFinished(outcome, pauseMinutes);
  };

  return (
    <ChatSheet
      visible={visible}
      compact
      onClose={() => finish('dismissed')}
      keyboardInset={keyboardInset}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Title style={styles.title}>{t('intervention.title')}</Title>
        </View>
        <Chip label={t('intervention.aiBadge')} tone="accent" />
      </View>
      <ChatThread
        messages={session.messages}
        sending={session.sending}
        active={visible}
        emptyLabel={session.emptyLabel}
      />
      <View style={styles.shortcuts}>
        {disable && session.pauseOffered && !pauseAlreadyActive
          ? PAUSE_DURATION_PRESETS.map(minutes => (
              <ShortcutChip
                key={minutes}
                label={t('intervention.pauseMinutes', { minutes })}
                tone="accent"
                onPress={() => finish('paused_temporarily', minutes)}
              />
            ))
          : null}
        <ShortcutChip
          label={
            disable ? t('intervention.skipDisable') : t('intervention.skipBlocked')
          }
          tone={disable ? 'warn' : 'muted'}
          onPress={() =>
            finish(
              disable
                ? disableOutcomeForSkip(session.userTurns)
                : blockedOutcomeForSkip(session.userTurns),
            )
          }
        />
        <ShortcutChip
          label={t('intervention.back')}
          onPress={() => finish('dismissed')}
        />
      </View>
      {session.shouldClose ? null : (
        <View style={styles.composerWrap}>
          <ChatComposer
            draft={session.draft}
            onChangeDraft={session.setDraft}
            canSend={session.canSend}
            onSend={text => {
              session.send(text).catch(() => undefined);
            }}
          />
        </View>
      )}
    </ChatSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexShrink: 0,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 22,
    color: colors.ink,
  },
  shortcuts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    flexShrink: 0,
  },
  shortcut: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  shortcutPressed: {
    opacity: 0.8,
  },
  shortcutLabel: {
    ...type.caption,
    letterSpacing: 0.2,
  },
  composerWrap: {
    flexShrink: 0,
  },
});
