import React, { useState } from 'react';
import { KeyboardScrollView } from '../../components/KeyboardScrollView';
import { ScheduleForm } from '../../components/ScheduleForm';
import { Muted, PrimaryButton } from '../../components/ui';
import { applySchedule, enableSystem } from '../../application/runtime';
import { scheduleForPlan } from '../../domain/featureGates';
import { isScheduleConfigured, SETUP_STEP_INDEX } from '../../domain/setupGate';
import { useEntitlement } from '../../hooks/useEntitlement';
import { nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { useScheduleStore } from '../../stores/scheduleStore';
import { makeStyles, spacing } from '../../theme';
import { SetupFrame } from './SetupFrame';

export function SetupScheduleScreen() {
  const saved = useScheduleStore(s => s.schedule);
  const confirmSchedule = useOnboardingStore(s => s.confirmSchedule);
  const unconfirmApps = useOnboardingStore(s => s.unconfirmApps);
  const entitlement = useEntitlement();
  const [draft, setDraft] = useState(() => scheduleForPlan(saved, entitlement.plus));
  const canContinue = isScheduleConfigured(draft);
  const styles = useStyles();

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.schedule}
      title={t('setup.scheduleTitle')}
      onBack={unconfirmApps}
      footer={
        <>
          {canContinue ? null : (
            <Muted small style={styles.center}>
              {t('schedule.needDay')}
            </Muted>
          )}
          <PrimaryButton
            label={t('common.continue')}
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
        <ScheduleForm schedule={draft} onChange={setDraft} plus={entitlement.plus} />
      </KeyboardScrollView>
    </SetupFrame>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.md,
  },
  center: {
    textAlign: 'center',
  },
}));
