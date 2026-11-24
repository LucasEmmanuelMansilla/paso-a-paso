import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { AppText, Field, Figure, FigureRow, Muted, PrimaryButton, Section } from '../../components/ui';
import { PresetChip } from '../../components/PresetChip';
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
import { SetupFrame } from './SetupFrame';

export function SetupConversionScreen() {
  const settings = useSettingsStore(s => s.settings);
  const patch = useSettingsStore(s => s.patch);
  const setConversion = useSettingsStore(s => s.setConversion);
  const confirmConversion = useOnboardingStore(s => s.confirmConversion);
  const unconfirmSchedule = useOnboardingStore(s => s.unconfirmSchedule);
  const entitlement = useEntitlement();
  const styles = useStyles();
  const customConversion = canUseCustomConversion(entitlement.plus);
  const [stepsText, setStepsText] = useState(
    String(settings.conversion.stepsPerCreditMinute),
  );
  const [goalText, setGoalText] = useState(String(settings.dailyStepGoal));

  const steps = clampStepsPerCreditMinute(Number(stepsText));
  const goal = clampDailyStepGoal(Number(goalText));
  const canContinue = Number(stepsText) >= 1 && Number(goalText) >= 1;
  const previewMinutes = useMemo(
    () => (steps > 0 ? Math.floor(goal / steps) : 0),
    [goal, steps],
  );

  const saveAndContinue = () => {
    if (!canContinue) {
      return;
    }
    setConversion({ stepsPerCreditMinute: steps });
    patch({ dailyStepGoal: goal });
    confirmConversion();
  };

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.conversion}
      title={t('setup.conversionTitle')}
      body={t('setup.conversionBody')}
      onBack={unconfirmSchedule}
      footer={
        <>
          {!canContinue ? <Muted>{t('setup.conversionNeedValue')}</Muted> : null}
          <PrimaryButton
            label={t('setup.conversionContinue')}
            disabled={!canContinue}
            onPress={saveAndContinue}
          />
        </>
      }>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FigureRow>
          <Figure
            value={canContinue ? `${previewMinutes} min` : '—'}
            label={t('setup.conversionPreviewLabel')}
          />
          <Figure
            value={canContinue ? String(steps) : '—'}
            label={t('setup.conversionStepsShort')}
          />
        </FigureRow>
        <Section first title={t('setup.conversionStepsLabel')}>
          <View style={styles.presets} accessibilityRole="radiogroup">
            {STEP_MINUTE_PRESETS.map(value => (
              <PresetChip
                key={value}
                label={String(value)}
                selected={steps === value && Number(stepsText) === value}
                onPress={() => {
                  setStepsText(String(value));
                  setConversion({ stepsPerCreditMinute: value });
                }}
              />
            ))}
          </View>
          {customConversion ? (
            <Field
              keyboardType="number-pad"
              accessibilityLabel={t('setup.conversionStepsLabel')}
              placeholder={t('setup.conversionCustom')}
              value={stepsText}
              onChangeText={setStepsText}
            />
          ) : null}
        </Section>
        <Section title={t('setup.conversionGoalLabel')}>
          <View style={styles.presets} accessibilityRole="radiogroup">
            {DAILY_GOAL_PRESETS.map(value => (
              <PresetChip
                key={value}
                label={value.toLocaleString('es-ES')}
                selected={goal === value && Number(goalText) === value}
                onPress={() => {
                  setGoalText(String(value));
                  patch({ dailyStepGoal: value });
                }}
              />
            ))}
          </View>
          {customConversion ? (
            <Field
              keyboardType="number-pad"
              accessibilityLabel={t('setup.conversionGoalLabel')}
              placeholder={t('setup.conversionCustom')}
              value={goalText}
              onChangeText={setGoalText}
            />
          ) : null}
        </Section>
        {canContinue ? (
          <AppText variant="small" tone="muted">
            {t('setup.conversionPreview', {
              goal: goal.toLocaleString('es-ES'),
              minutes: previewMinutes,
            })}
          </AppText>
        ) : null}
      </ScrollView>
    </SetupFrame>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
}));
