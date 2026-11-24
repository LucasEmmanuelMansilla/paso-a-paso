import React, { useState } from 'react';
import { Keyboard } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { ScheduleForm } from '../components/ScheduleForm';
import { Footer, Muted, PrimaryButton, Screen } from '../components/ui';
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
  const navigation = useNavigation();
  const styles = useStyles();
  const saved = useScheduleStore(s => s.schedule);
  const [draft, setDraft] = useState(saved);
  const hasDay = hasEnabledScheduleDay(draft);
  const canSave = hasDay && !schedulesEqual(draft, saved);
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const formSchedule = entitlement.plus ? draft : scheduleForPlan(draft, false);

  return (
    <Screen safeTop={false} safeBottom>
      {upgrade.modal}
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <ScheduleForm
          schedule={formSchedule}
          onChange={setDraft}
          plus={entitlement.plus}
          onRequestUpgrade={() => upgrade.requestUpgrade('schedule')}
        />
      </KeyboardScrollView>
      <Footer>
        {hasDay ? null : <Muted style={styles.center}>{t('schedule.needDay')}</Muted>}
        <PrimaryButton
          label={t('common.save')}
          disabled={!canSave}
          onPress={() => {
            Keyboard.dismiss();
            applySchedule({ ...draft, enabled: true });
            navigation.goBack();
          }}
        />
      </Footer>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.lg,
  },
  center: {
    textAlign: 'center',
  },
}));
