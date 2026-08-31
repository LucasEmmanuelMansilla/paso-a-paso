import React, { useEffect, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card, Field, GhostButton, Muted, PrimaryButton, Screen, SwitchRow, Title } from '../components/ui';
import { AccessibilityDisclosureModal } from '../components/AccessibilityDisclosure';
import { useSettingsStore } from '../stores/settingsStore';
import { nativeAppBlock } from '../infrastructure/native/modules';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { enableSystem, pushNativePolicy } from '../application/runtime';
import { consumeCredits } from '../domain/creditLedger';
import { appClock } from '../infrastructure/native/clock';
import { useCreditsStore } from '../stores/creditsStore';
import {
  clampDailyStepGoal,
  clampStepsPerCreditMinute,
  MINUTE_MS,
} from '../domain/defaults';
import { t } from '../i18n';
import { spacing } from '../theme';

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
  const setConversion = useSettingsStore(s => s.setConversion);
  const [permissions, setPermissions] = useState<PermissionStatus>(EMPTY_PERMISSIONS);
  const [a11yOpen, setA11yOpen] = useState(false);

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
      <AccessibilityDisclosureModal
        visible={a11yOpen}
        onDecline={() => setA11yOpen(false)}
        onAccept={() => {
          setA11yOpen(false);
          nativeAppBlock?.openAccessibilitySettings();
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('settings.title')}</Title>
        <Card>
          <SwitchRow
            title={t('settings.system')}
            value={settings.systemEnabled}
            onValueChange={value => {
              enableSystem(value).catch(() => undefined);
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
          <Field
            keyboardType="number-pad"
            value={String(settings.conversion.stepsPerCreditMinute)}
            onChangeText={value =>
              setConversion({
                stepsPerCreditMinute: clampStepsPerCreditMinute(Number(value)),
              })
            }
          />
          <Muted>{t('settings.metersPerMinute')}</Muted>
          <Field
            keyboardType="number-pad"
            value={String(settings.conversion.metersPerCreditMinute)}
            onChangeText={value =>
              setConversion({ metersPerCreditMinute: Math.max(1, Number(value) || 1) })
            }
          />
          <Muted>{t('settings.dailyGoal')}</Muted>
          <Field
            keyboardType="number-pad"
            value={String(settings.dailyStepGoal)}
            onChangeText={value =>
              patch({ dailyStepGoal: clampDailyStepGoal(Number(value) || 0) })
            }
          />
        </Card>
        <Card>
          <Title>{t('settings.permissions')}</Title>
          <Muted>
            {t('settings.accessibility')}: {permLabel(permissions.accessibility, true)}
          </Muted>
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
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 48,
  },
});
