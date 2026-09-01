import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { KeyboardScrollView } from '../../components/KeyboardScrollView';
import { ScheduleForm } from '../../components/ScheduleForm';
import { Muted, PrimaryButton } from '../../components/ui';
import { applySchedule, enableSystem } from '../../application/runtime';
import { dayKeyFromWall } from '../../domain/clock';
import { isScheduleConfigured, SETUP_STEP_INDEX } from '../../domain/setupGate';
import { useEntitlement } from '../../hooks/useEntitlement';
import { nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { useScheduleStore } from '../../stores/scheduleStore';
import { spacing } from '../../theme';
import { SetupFrame } from './SetupFrame';

export function SetupScheduleScreen() {
  const saved = useScheduleStore(s => s.schedule);
  const [draft, setDraft] = useState(saved);
  const confirmSchedule = useOnboardingStore(s => s.confirmSchedule);
  const unconfirmApps = useOnboardingStore(s => s.unconfirmApps);
  const canContinue = isScheduleConfigured(draft);
  const entitlement = useEntitlement();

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
              applySchedule({ ...draft, enabled: true });
              confirmSchedule();
              if (!nativeAppBlock) {
                enableSystem(true).catch(() => undefined);
              }
            }}
          />
        </>
      }>
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <ScheduleForm
          schedule={draft}
          onChange={setDraft}
          plus={entitlement.plus}
        />
      </KeyboardScrollView>
    </SetupFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
});
