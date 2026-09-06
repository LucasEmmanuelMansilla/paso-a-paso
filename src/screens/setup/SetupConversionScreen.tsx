import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Field, Muted, PrimaryButton } from '../../components/ui';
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
import { colors, radius, spacing, type } from '../../theme';
import { SetupFrame } from './SetupFrame';

export function SetupConversionScreen() {
  const settings = useSettingsStore(s => s.settings);
  const patch = useSettingsStore(s => s.patch);
  const setConversion = useSettingsStore(s => s.setConversion);
  const confirmConversion = useOnboardingStore(s => s.confirmConversion);
  const unconfirmSchedule = useOnboardingStore(s => s.unconfirmSchedule);
  const entitlement = useEntitlement();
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
        <Card>
          <Muted>{t('setup.conversionStepsLabel')}</Muted>
          <View style={styles.presets}>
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
            <>
              <Muted>{t('setup.conversionCustom')}</Muted>
              <Field
                keyboardType="number-pad"
                value={stepsText}
                onChangeText={setStepsText}
              />
            </>
          ) : null}
        </Card>
        <Card>
          <Muted>{t('setup.conversionGoalLabel')}</Muted>
          <View style={styles.presets}>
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
            <>
              <Muted>{t('setup.conversionCustom')}</Muted>
              <Field keyboardType="number-pad" value={goalText} onChangeText={setGoalText} />
            </>
          ) : null}
        </Card>
        {canContinue ? (
          <Muted>
            {t('setup.conversionPreview', {
              goal: goal.toLocaleString('es-ES'),
              minutes: previewMinutes,
            })}
          </Muted>
        ) : null}
      </ScrollView>
    </SetupFrame>
  );
}

function PresetChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : null]}
      accessibilityRole="button"
      accessibilityState={{ selected }}>
      <Text style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.cardHigh,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  chipLabel: {
    ...type.caption,
    color: colors.muted,
  },
  chipLabelSelected: {
    color: colors.accent,
  },
});
