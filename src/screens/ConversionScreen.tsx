import React, { useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { PresetPicker } from '../components/PresetPicker';
import { AppText, Footer, Icon, Muted, PrimaryButton, Screen, SwitchRow } from '../components/ui';
import { useUpgradePlanModal } from '../components/UpgradePlanModal';
import { pushNativePolicy } from '../application/runtime';
import {
  DAILY_GOAL_PRESETS,
  METERS_MINUTE_PRESETS,
  STEP_MINUTE_PRESETS,
} from '../domain/defaults';
import { canUseAdditiveMode, canUseCustomConversion } from '../domain/featureGates';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { useSettingsStore } from '../stores/settingsStore';
import { makeStyles, spacing, useTheme } from '../theme';
import {
  commitConversionDraft,
  conversionDraftFromSettings,
  conversionDraftIsDirty,
  conversionDraftIsValid,
  conversionPreview,
  type ConversionDraft,
} from './conversionDraft';

export function ConversionScreen() {
  const navigation = useNavigation();
  const styles = useStyles();
  const { c } = useTheme();
  const settings = useSettingsStore(s => s.settings);
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const custom = canUseCustomConversion(entitlement.plus);
  const [draft, setDraft] = useState<ConversionDraft>(() =>
    conversionDraftFromSettings(settings),
  );
  const [advanced, setAdvanced] = useState(false);
  const valid = conversionDraftIsValid(draft);
  const canSave = valid && conversionDraftIsDirty(draft, settings);

  const save = () => {
    const next = commitConversionDraft(draft, useSettingsStore.getState().settings);
    if (!next) {
      return;
    }
    Keyboard.dismiss();
    useSettingsStore.getState().patch(next);
    pushNativePolicy().catch(() => undefined);
    navigation.goBack();
  };

  return (
    <Screen safeTop={false} safeBottom>
      {upgrade.modal}
      <KeyboardScrollView contentContainerStyle={styles.content}>
        {valid ? <Muted>{conversionPreview(draft)}</Muted> : null}
        <PresetPicker
          title={t('conversion.stepsPerMinute')}
          label={t('conversion.stepsPerMinute')}
          presets={STEP_MINUTE_PRESETS}
          text={draft.stepsText}
          custom={custom}
          onLocked={() => upgrade.requestUpgrade('numbers')}
          onChange={stepsText => setDraft(current => ({ ...current, stepsText }))}
        />
        <PresetPicker
          title={t('conversion.dailyGoal')}
          label={t('conversion.dailyGoal')}
          presets={DAILY_GOAL_PRESETS}
          text={draft.goalText}
          custom={custom}
          onChange={goalText => setDraft(current => ({ ...current, goalText }))}
        />

        <View style={styles.advanced}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: advanced }}
            onPress={() => setAdvanced(value => !value)}
            style={({ pressed }) => [styles.advancedHead, pressed ? styles.pressed : null]}>
            <AppText variant="subtitle" style={styles.grow}>
              {t('conversion.advanced')}
            </AppText>
            <Icon name={advanced ? 'up' : 'down'} size={20} color={c.muted} />
          </Pressable>
          {advanced ? (
            <View style={styles.advancedBody}>
              <PresetPicker
                title={t('conversion.metersPerMinute')}
                label={t('conversion.metersPerMinute')}
                presets={METERS_MINUTE_PRESETS}
                text={draft.metersText}
                custom={custom}
                onChange={metersText => setDraft(current => ({ ...current, metersText }))}
              />
              <SwitchRow
                title={t('conversion.additive')}
                subtitle={t('conversion.additiveHint')}
                value={settings.conversion.mode === 'additive'}
                onValueChange={additive => {
                  if (!canUseAdditiveMode(entitlement.plus)) {
                    upgrade.requestUpgrade('additive');
                    return;
                  }
                  useSettingsStore.getState().setConversion({
                    mode: additive ? 'additive' : 'best_of',
                  });
                  pushNativePolicy().catch(() => undefined);
                }}
              />
            </View>
          ) : null}
        </View>
      </KeyboardScrollView>
      <Footer>
        {valid ? null : (
          <AppText variant="small" tone="danger" style={styles.center} accessibilityRole="alert">
            {t('conversion.needValue')}
          </AppText>
        )}
        <PrimaryButton label={t('common.save')} disabled={!canSave} onPress={save} />
      </Footer>
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.lg,
  },
  advanced: {
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  advancedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
  },
  advancedBody: {
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.8,
  },
  grow: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
}));
