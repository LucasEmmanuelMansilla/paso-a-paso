import React, { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import {
  AppModal,
  Card,
  Chip,
  Field,
  GhostButton,
  Muted,
  PrimaryButton,
  Screen,
  SwitchRow,
  Title,
} from '../components/ui';
import { PresetChip } from '../components/PresetChip';
import { AccessibilityDisclosureModal } from '../components/AccessibilityDisclosure';
import { SamsungAccessibilityHint } from '../components/SamsungAccessibilityHint';
import { useSettingsStore } from '../stores/settingsStore';
import { nativeAppBlock } from '../infrastructure/native/modules';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { enableSystem, pushNativePolicy } from '../application/runtime';
import { applyDisableInterventionOutcome } from '../application/applyDisableIntervention';
import { InterventionSheet } from '../components/InterventionSheet';
import { consumeCredits } from '../domain/creditLedger';
import { appClock } from '../infrastructure/native/clock';
import { useCreditsStore } from '../stores/creditsStore';
import {
  DAILY_GOAL_PRESETS,
  METERS_MINUTE_PRESETS,
  MINUTE_MS,
  STEP_MINUTE_PRESETS,
} from '../domain/defaults';
import { canUseAdditiveMode, canUseCustomConversion } from '../domain/featureGates';
import { useEntitlement } from '../hooks/useEntitlement';
import { useUpgradePlanModal } from '../components/UpgradePlanModal';
import { logout } from '../application/auth';
import { t } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { spacing } from '../theme';
import {
  commitConversionDraft,
  conversionDraftFromSettings,
  conversionDraftIsDirty,
  conversionDraftIsValid,
  type ConversionDraft,
} from './conversionDraft';

const EMPTY_PERMISSIONS: PermissionStatus = {
  activityRecognition: false,
  usageStats: false,
  overlay: false,
  accessibility: false,
  notifications: false,
  exactAlarms: false,
  healthConnect: false,
  motion: false,
};

function permLabel(ok: boolean, female = false): string {
  return ok ? t(female ? 'common.grantedFemale' : 'common.granted') : t('common.missing');
}

export function SettingsScreen() {
  const navigation = useNavigation();
  const settings = useSettingsStore(s => s.settings);
  const patch = useSettingsStore(s => s.patch);
  const email = useAuthStore(s => s.session?.email);
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const [permissions, setPermissions] = useState<PermissionStatus>(EMPTY_PERMISSIONS);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [conversionModalOpen, setConversionModalOpen] = useState(false);
  const [disableInterventionOpen, setDisableInterventionOpen] = useState(false);
  const [draft, setDraft] = useState<ConversionDraft>(() =>
    conversionDraftFromSettings(settings),
  );
  const conversionDirty = conversionDraftIsDirty(draft, settings);
  const conversionValid = conversionDraftIsValid(draft);
  const canSaveConversion = conversionDirty && conversionValid;

  useFocusEffect(
    useCallback(() => {
      setConversionModalOpen(false);
      setDraft(conversionDraftFromSettings(useSettingsStore.getState().settings));
    }, []),
  );

  useEffect(() => {
    const load = () => {
      nativeAppBlock
        ?.getPermissionStatus()
        .then(setPermissions)
        .catch(() => undefined);
    };
    load();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        load();
      }
    });
    return () => sub.remove();
  }, []);

  const confirmConversion = () => {
    if (!canSaveConversion) {
      return;
    }
    Keyboard.dismiss();
    setConversionModalOpen(true);
  };

  const applyConversion = () => {
    const current = useSettingsStore.getState().settings;
    const next = commitConversionDraft(draft, current);
    if (!next) {
      return;
    }
    useSettingsStore.getState().patch(next);
    setDraft(conversionDraftFromSettings(next));
    pushNativePolicy().catch(() => undefined);
  };

  const emergency = async () => {
    Alert.alert(t('settings.emergencyTitle'), t('settings.emergencyBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.emergencyConfirm'),
        onPress: async () => {
          await appClock.refresh();
          const ledger = useCreditsStore.getState().ledger;
          const withBalance =
            ledger.balanceMs >= 15 * MINUTE_MS
              ? ledger
              : { ...ledger, balanceMs: 15 * MINUTE_MS };
          const result = consumeCredits(withBalance, 15 * MINUTE_MS, appClock);
          useCreditsStore.getState().setLedger(result.ledger);
          await pushNativePolicy();
        },
      },
    ]);
  };

  return (
    <Screen>
      {upgrade.modal}
      <AppModal
        visible={conversionModalOpen}
        onClose={() => setConversionModalOpen(false)}
        onAction={applyConversion}
        chip={t('settings.conversion')}
        chipTone="accent"
        title={t('settings.conversionConfirm')}
        body={t('settings.conversionConfirmBody')}
        actionLabel={t('common.save')}
      />
      <AccessibilityDisclosureModal
        visible={a11yOpen}
        onDecline={() => setA11yOpen(false)}
        onAccept={() => {
          setA11yOpen(false);
          nativeAppBlock?.openAccessibilitySettings();
        }}
      />
      <InterventionSheet
        visible={disableInterventionOpen}
        trigger="disable_system_attempt"
        onFinished={(outcome, pauseMinutes) => {
          applyDisableInterventionOutcome(outcome, pauseMinutes)
            .catch(() => undefined)
            .finally(() => setDisableInterventionOpen(false));
        }}
      />
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <Title>{t('settings.title')}</Title>
        <Card>
          <Title>{t('auth.account')}</Title>
          {email ? <Muted>{email}</Muted> : null}
          <GhostButton
            label={t('auth.logout')}
            onPress={() => {
              logout().catch(() => undefined);
            }}
          />
        </Card>
        <Card>
          <Chip
            label={
              entitlement.source === 'plus' || entitlement.source === 'unmanaged'
                ? t('plus.settingsStatusPlus')
                : t('plus.settingsStatusFree')
            }
            tone="accent"
          />
          <Muted>
            {entitlement.source === 'plus' || entitlement.source === 'unmanaged'
              ? t('plus.settingsBodyPlus')
              : t('plus.settingsBodyFree')}
          </Muted>
          <GhostButton
            label={
              entitlement.source === 'plus' || entitlement.source === 'unmanaged'
                ? t('plus.settingsManagePlus')
                : t('plus.settingsManage')
            }
            onPress={() => navigation.navigate('Paywall' as never)}
          />
        </Card>
        <Card>
          <SwitchRow
            title={t('settings.system')}
            value={settings.systemEnabled}
            onValueChange={value => {
              if (!value) {
                setDisableInterventionOpen(true);
                return;
              }
              enableSystem(true).catch(() => undefined);
            }}
          />
          <SwitchRow
            title={t('settings.notifications')}
            value={settings.notificationsEnabled}
            onValueChange={notificationsEnabled => patch({ notificationsEnabled })}
          />
        </Card>
        <Card>
          <Title>{t('settings.conversion')}</Title>
          <Muted>{t('settings.stepsPerMinute')}</Muted>
          <View style={styles.presets}>
            {STEP_MINUTE_PRESETS.map(value => (
              <PresetChip
                key={`steps-${value}`}
                label={String(value)}
                selected={Number(draft.stepsText) === value}
                onPress={() => setDraft(current => ({ ...current, stepsText: String(value) }))}
              />
            ))}
          </View>
          {canUseCustomConversion(entitlement.plus) ? (
            <>
              <Muted>{t('setup.conversionCustom')}</Muted>
              <Field
                keyboardType="number-pad"
                value={draft.stepsText}
                onChangeText={value => setDraft(current => ({ ...current, stepsText: value }))}
              />
            </>
          ) : (
            <Pressable
              onPress={upgrade.requestUpgrade}
              accessibilityRole="button"
              accessibilityLabel={t('plus.upgradeTitle')}>
              <Muted>{t('plus.conversionLocked')}</Muted>
            </Pressable>
          )}
          <Muted>{t('settings.metersPerMinute')}</Muted>
          <View style={styles.presets}>
            {METERS_MINUTE_PRESETS.map(value => (
              <PresetChip
                key={`meters-${value}`}
                label={String(value)}
                selected={Number(draft.metersText) === value}
                onPress={() => setDraft(current => ({ ...current, metersText: String(value) }))}
              />
            ))}
          </View>
          {canUseCustomConversion(entitlement.plus) ? (
            <Field
              keyboardType="number-pad"
              value={draft.metersText}
              onChangeText={value => setDraft(current => ({ ...current, metersText: value }))}
            />
          ) : null}
          <Muted>{t('settings.dailyGoal')}</Muted>
          <View style={styles.presets}>
            {DAILY_GOAL_PRESETS.map(value => (
              <PresetChip
                key={`goal-${value}`}
                label={value.toLocaleString('es-ES')}
                selected={Number(draft.goalText) === value}
                onPress={() => setDraft(current => ({ ...current, goalText: String(value) }))}
              />
            ))}
          </View>
          {canUseCustomConversion(entitlement.plus) ? (
            <Field
              keyboardType="number-pad"
              value={draft.goalText}
              onChangeText={value => setDraft(current => ({ ...current, goalText: value }))}
            />
          ) : null}
          <SwitchRow
            title={t('plus.additive')}
            subtitle={t('plus.additiveHint')}
            value={settings.conversion.mode === 'additive'}
            onValueChange={additive => {
              if (!canUseAdditiveMode(entitlement.plus)) {
                upgrade.requestUpgrade();
                return;
              }
              useSettingsStore.getState().setConversion({
                mode: additive ? 'additive' : 'best_of',
              });
              pushNativePolicy().catch(() => undefined);
            }}
          />
          {conversionDirty ? (
            <>
              <Muted>
                {conversionValid
                  ? t('settings.conversionUnconfirmedHint')
                  : t('settings.conversionNeedValue')}
              </Muted>
              <PrimaryButton
                label={t('settings.conversionConfirm')}
                disabled={!canSaveConversion}
                onPress={confirmConversion}
              />
              <GhostButton
                label={t('common.cancel')}
                onPress={() => setDraft(conversionDraftFromSettings(settings))}
              />
            </>
          ) : null}
        </Card>
        <Card>
          <Title>{t('settings.permissions')}</Title>
          <Muted>
            {t('settings.accessibility')}: {permLabel(permissions.accessibility, true)}
          </Muted>
          {!permissions.accessibility ? <SamsungAccessibilityHint /> : null}
          <Muted>{t('disclosure.a11yCard')}</Muted>
          <Muted>
            {t('settings.overlay')}: {permLabel(permissions.overlay)}
          </Muted>
          <Muted>{t('disclosure.overlayBody')}</Muted>
          <Muted>
            {t('settings.usage')}: {permLabel(permissions.usageStats)}
          </Muted>
          <Muted>{t('disclosure.usageBody')}</Muted>
          <Muted>
            {t('settings.motion')}: {permLabel(permissions.activityRecognition || permissions.motion, true)}
          </Muted>
          <Muted>{t('disclosure.motionBody')}</Muted>
          <Muted>
            {t('settings.alarms')}: {permLabel(permissions.exactAlarms, true)}
          </Muted>
          <Muted>{t('disclosure.alarmsBody')}</Muted>
          <GhostButton
            label={t('settings.openAccessibility')}
            onPress={() => setA11yOpen(true)}
          />
          <GhostButton
            label={t('settings.openOverlay')}
            onPress={() => nativeAppBlock?.openOverlaySettings()}
          />
          <GhostButton
            label={t('settings.openUsage')}
            onPress={() => nativeAppBlock?.openUsageAccessSettings()}
          />
          <GhostButton
            label={t('settings.openAlarms')}
            onPress={() => nativeAppBlock?.openExactAlarmSettings()}
          />
        </Card>
        <Card>
          <Title>{t('settings.privacy')}</Title>
          <Muted>{t('settings.privacyBody')}</Muted>
          <GhostButton
            label={t('settings.openPrivacy')}
            onPress={() => navigation.navigate('Privacy' as never)}
          />
          <Muted>{t('settings.termsBody')}</Muted>
          <GhostButton
            label={t('settings.openTerms')}
            onPress={() => navigation.navigate('Terms' as never)}
          />
        </Card>
        <PrimaryButton label={t('settings.emergency')} onPress={emergency} variant="warn" />
      </KeyboardScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 48,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
