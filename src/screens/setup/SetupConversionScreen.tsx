import React, { useState } from 'react';
import { KeyboardScrollView } from '../../components/KeyboardScrollView';
import { PresetPicker } from '../../components/PresetPicker';
import { Muted, PrimaryButton } from '../../components/ui';
import {
  clampDailyStepGoal,
  clampStepsPerCreditMinute,
  DAILY_GOAL_PRESETS,
  STEP_MINUTE_PRESETS,
} from '../../domain/defaults';
import { SETUP_STEP_INDEX } from '../../domain/setupGate';
import { canUseCustomConversion } from '../../domain/featureGates';
import { useEntitlement } from '../../hooks/useEntitlement';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { makeStyles, spacing } from '../../theme';
import { conversionPreview } from '../conversionDraft';
import { SetupFrame } from './SetupFrame';

export function SetupConversionScreen() {
  const settings = useSettingsStore(s => s.settings);
  const patch = useSettingsStore(s => s.patch);
  const setConversion = useSettingsStore(s => s.setConversion);
  const confirmConversion = useOnboardingStore(s => s.confirmConversion);
  const unconfirmSchedule = useOnboardingStore(s => s.unconfirmSchedule);
  const entitlement = useEntitlement();
  const styles = useStyles();
  const custom = canUseCustomConversion(entitlement.plus);
  const [stepsText, setStepsText] = useState(String(settings.conversion.stepsPerCreditMinute));
  const [goalText, setGoalText] = useState(String(settings.dailyStepGoal));
  const canContinue = Number(stepsText) >= 1 && Number(goalText) >= 1;

  const saveAndContinue = () => {
    if (!canContinue) {
      return;
    }
    setConversion({ stepsPerCreditMinute: clampStepsPerCreditMinute(Number(stepsText)) });
    patch({ dailyStepGoal: clampDailyStepGoal(Number(goalText)) });
    confirmConversion();
  };

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.conversion}
      title={t('setup.conversionTitle')}
      onBack={unconfirmSchedule}
      footer={
        <>
          <Muted style={styles.center}>
            {canContinue
              ? conversionPreview({ stepsText, goalText })
              : t('conversion.needValue')}
          </Muted>
          <PrimaryButton
            label={t('common.continue')}
            disabled={!canContinue}
            onPress={saveAndContinue}
          />
        </>
      }>
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <PresetPicker
          label={t('setup.conversionTitle')}
          presets={STEP_MINUTE_PRESETS}
          text={stepsText}
          custom={custom}
          onChange={setStepsText}
        />
        <PresetPicker
          title={t('conversion.dailyGoal')}
          label={t('conversion.dailyGoal')}
          presets={DAILY_GOAL_PRESETS}
          text={goalText}
          custom={custom}
          onChange={setGoalText}
        />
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
