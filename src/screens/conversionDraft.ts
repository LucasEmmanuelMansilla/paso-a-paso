import {
  clampDailyStepGoal,
  clampMetersPerCreditMinute,
  clampStepsPerCreditMinute,
} from '../domain/defaults';
import type { UserSettings } from '../domain/models';

export type ConversionDraft = {
  stepsText: string;
  metersText: string;
  goalText: string;
};

export function conversionDraftFromSettings(settings: UserSettings): ConversionDraft {
  return {
    stepsText: String(settings.conversion.stepsPerCreditMinute),
    metersText: String(settings.conversion.metersPerCreditMinute),
    goalText: String(settings.dailyStepGoal),
  };
}

export function conversionDraftIsDirty(
  draft: ConversionDraft,
  settings: UserSettings,
): boolean {
  const saved = conversionDraftFromSettings(settings);
  return (
    draft.stepsText !== saved.stepsText ||
    draft.metersText !== saved.metersText ||
    draft.goalText !== saved.goalText
  );
}

export function conversionDraftIsValid(draft: ConversionDraft): boolean {
  return (
    isPositiveNumber(draft.stepsText) &&
    isPositiveNumber(draft.metersText) &&
    isPositiveNumber(draft.goalText)
  );
}

export function commitConversionDraft(
  draft: ConversionDraft,
  settings: UserSettings,
): UserSettings | null {
  if (!conversionDraftIsDirty(draft, settings) || !conversionDraftIsValid(draft)) {
    return null;
  }
  return {
    ...settings,
    dailyStepGoal: clampDailyStepGoal(Number(draft.goalText)),
    conversion: {
      ...settings.conversion,
      stepsPerCreditMinute: clampStepsPerCreditMinute(Number(draft.stepsText)),
      metersPerCreditMinute: clampMetersPerCreditMinute(Number(draft.metersText)),
    },
  };
}

function isPositiveNumber(value: string): boolean {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1;
}
