import React, { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { ScheduleForm } from '../components/ScheduleForm';
import { Muted, PrimaryButton, Screen, Title } from '../components/ui';
import { applySchedule } from '../application/runtime';
import { hasEnabledScheduleDay } from '../domain/setupGate';
import { schedulesEqual } from '../domain/schedule';
import { t } from '../i18n';
import { useScheduleStore } from '../stores/scheduleStore';
import { spacing } from '../theme';

export function ScheduleScreen() {
  const saved = useScheduleStore(s => s.schedule);
  const [draft, setDraft] = useState(saved);
  const dirty = !schedulesEqual(draft, saved);
  const hasDay = hasEnabledScheduleDay(draft);
  const canSave = dirty && hasDay;

  useFocusEffect(
    useCallback(() => {
      setDraft(useScheduleStore.getState().schedule);
    }, []),
  );

  return (
    <Screen>
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <Title>{t('schedule.title')}</Title>
        <ScheduleForm schedule={draft} onChange={setDraft} />
        {dirty && !hasDay ? <Muted>{t('schedule.needDay')}</Muted> : null}
        {dirty && hasDay ? <Muted>{t('schedule.unconfirmedHint')}</Muted> : null}
        <PrimaryButton
          label={t('schedule.confirm')}
          disabled={!canSave}
          onPress={() => applySchedule({ ...draft, enabled: true })}
        />
      </KeyboardScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 40,
  },
});
