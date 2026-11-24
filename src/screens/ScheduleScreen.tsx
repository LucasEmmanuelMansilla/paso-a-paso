import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { ScheduleForm } from '../components/ScheduleForm';
import { Muted, PrimaryButton, Screen, Title } from '../components/ui';
import { applySchedule } from '../application/runtime';
import { scheduleForPlan } from '../domain/featureGates';
import { hasEnabledScheduleDay } from '../domain/setupGate';
import { schedulesEqual } from '../domain/schedule';
import { useEntitlement } from '../hooks/useEntitlement';
import { useUpgradePlanModal } from '../components/UpgradePlanModal';
import { t } from '../i18n';
import { useScheduleStore } from '../stores/scheduleStore';
import { makeStyles, spacing } from '../theme';

export function ScheduleScreen() {
  const styles = useStyles();
  const saved = useScheduleStore(s => s.schedule);
  const [draft, setDraft] = useState(saved);
  const dirty = !schedulesEqual(draft, saved);
  const hasDay = hasEnabledScheduleDay(draft);
  const canSave = dirty && hasDay;
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const formSchedule = entitlement.plus ? draft : scheduleForPlan(draft, false);

  useFocusEffect(
    useCallback(() => {
      setDraft(useScheduleStore.getState().schedule);
    }, []),
  );

  return (
    <Screen>
      {upgrade.modal}
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Title>{t('schedule.title')}</Title>
          <Muted>{t('schedule.subtitle')}</Muted>
        </View>
        <ScheduleForm
          schedule={formSchedule}
          onChange={setDraft}
          plus={entitlement.plus}
          onRequestUpgrade={upgrade.requestUpgrade}
        />
        {dirty ? (
          <View style={styles.footer}>
            <Muted small>{hasDay ? t('schedule.unconfirmedHint') : t('schedule.needDay')}</Muted>
            <PrimaryButton
              label={t('schedule.confirm')}
              disabled={!canSave}
              onPress={() => applySchedule({ ...draft, enabled: true })}
            />
          </View>
        ) : null}
      </KeyboardScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.lg - 4,
    paddingBottom: spacing.xxl,
  },
  intro: {
    gap: spacing.xs,
  },
  footer: {
    gap: spacing.sm,
  },
}));
