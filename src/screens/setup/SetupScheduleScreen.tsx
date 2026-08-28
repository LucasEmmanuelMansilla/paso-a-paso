import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Muted, PrimaryButton } from '../../components/ui';
import { isScheduleConfigured, SETUP_STEP_INDEX } from '../../domain/setupGate';
import { nativeAppBlock } from '../../infrastructure/native/modules';
import { enableSystem } from '../../application/runtime';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { useScheduleStore } from '../../stores/scheduleStore';
import { spacing } from '../../theme';
import { ScheduleForm } from '../ScheduleScreen';
import { SetupFrame } from './SetupFrame';

export function SetupScheduleScreen() {
  const schedule = useScheduleStore(s => s.schedule);
  const confirmSchedule = useOnboardingStore(s => s.confirmSchedule);
  const unconfirmApps = useOnboardingStore(s => s.unconfirmApps);
  const canContinue = isScheduleConfigured(schedule);

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.schedule}
      title={t('setup.scheduleTitle')}
      body={t('setup.scheduleBody')}
      onBack={unconfirmApps}
      footer={
        <>
          {!canContinue ? <Muted>{t('setup.scheduleNeedDay')}</Muted> : null}
          <PrimaryButton
            label={t('setup.scheduleContinue')}
            disabled={!canContinue}
            onPress={() => {
              confirmSchedule();
              if (!nativeAppBlock) {
                enableSystem(true).catch(() => undefined);
              }
            }}
          />
        </>
      }>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScheduleForm />
      </ScrollView>
    </SetupFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
});
