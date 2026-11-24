import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Keyboard, Pressable, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import {
  AppModal,
  AppText,
  Card,
  Chip,
  Field,
  GhostButton,
  Icon,
  ListRow,
  Muted,
  PrimaryButton,
  Screen,
  Section,
  SwitchRow,
  Title,
} from '../components/ui';
import { PresetChip } from '../components/PresetChip';
import { AccessibilityDisclosureModal } from '../components/AccessibilityDisclosure';
import { SamsungAccessibilityHint } from '../components/SamsungAccessibilityHint';
import { useSettingsStore } from '../stores/settingsStore';
import { nativeActivity, nativeAppBlock } from '../infrastructure/native/modules';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { enableSystem, pushNativePolicy } from '../application/runtime';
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
import { t } from '../i18n';
import { makeStyles, spacing, useTheme } from '../theme';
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

export function SettingsScreen() {
  const navigation = useNavigation();
  const settings = useSettingsStore(s => s.settings);
  const patch = useSettingsStore(s => s.patch);
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const [permissions, setPermissions] = useState<PermissionStatus>(EMPTY_PERMISSIONS);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [conversionModalOpen, setConversionModalOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const styles = useStyles();
  const { c } = useTheme();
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

  const runEmergency = async () => {
    await appClock.refresh();
    const ledger = useCreditsStore.getState().ledger;
    const withBalance =
      ledger.balanceMs >= 15 * MINUTE_MS ? ledger : { ...ledger, balanceMs: 15 * MINUTE_MS };
    const result = consumeCredits(withBalance, 15 * MINUTE_MS, appClock);
    useCreditsStore.getState().setLedger(result.ledger);
    await pushNativePolicy();
  };

  const plusActive = entitlement.source === 'plus' || entitlement.source === 'unmanaged';
  const customConversion = canUseCustomConversion(entitlement.plus);

  return (
    <Screen>
      {upgrade.modal}
      <AppModal
        visible={conversionModalOpen}
        onClose={() => setConversionModalOpen(false)}
        onAction={applyConversion}
        title={t('settings.conversionConfirm')}
        body={t('settings.conversionConfirmBody')}
        actionLabel={t('common.save')}
        closeLabel={t('common.cancel')}
      />
      <AppModal
        visible={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
        onAction={() => {
          runEmergency().catch(() => undefined);
        }}
        markLabel="15 min"
        title={t('settings.emergencyTitle')}
        body={t('settings.emergencyBody')}
        actionLabel={t('settings.emergencyConfirm')}
        closeLabel={t('common.cancel')}
      />
      <AccessibilityDisclosureModal
        visible={a11yOpen}
        onDecline={() => setA11yOpen(false)}
        onAccept={() => {
          setA11yOpen(false);
          nativeAppBlock?.openAccessibilitySettings();
        }}
      />
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <Title>{t('settings.title')}</Title>

        <Card style={styles.plan}>
          <View style={styles.planHead}>
            <View style={styles.grow}>
              <AppText variant="subtitle">
                {plusActive ? t('plus.settingsStatusPlus') : t('plus.settingsStatusFree')}
              </AppText>
              <Muted small>
                {plusActive ? t('plus.settingsBodyPlus') : t('plus.settingsBodyFree')}
              </Muted>
            </View>
            {plusActive ? <Chip label={t('plus.activeChip')} tone="accent" /> : null}
          </View>
          <PrimaryButton
            label={plusActive ? t('plus.settingsManagePlus') : t('plus.settingsManage')}
            variant={plusActive ? 'ghost' : 'primary'}
            onPress={() => navigation.navigate('Paywall' as never)}
          />
        </Card>

        <Section first>
          <SwitchRow
            title={t('settings.system')}
            subtitle={t('settings.systemHint')}
            value={settings.systemEnabled}
            onValueChange={value => {
              enableSystem(value).catch(() => undefined);
            }}
          />
          <SwitchRow
            title={t('settings.notifications')}
            subtitle={t('settings.notificationsHint')}
            value={settings.notificationsEnabled}
            onValueChange={notificationsEnabled => patch({ notificationsEnabled })}
          />
        </Section>

        <Section title={t('settings.conversion')} caption={t('settings.conversionHint')}>
          <AppText variant="bodyStrong">{t('settings.stepsPerMinute')}</AppText>
          <View style={styles.presets} accessibilityRole="radiogroup">
            {STEP_MINUTE_PRESETS.map(value => (
              <PresetChip
                key={`steps-${value}`}
                label={String(value)}
                selected={Number(draft.stepsText) === value}
                onPress={() => setDraft(current => ({ ...current, stepsText: String(value) }))}
              />
            ))}
          </View>
          {customConversion ? (
            <Field
              keyboardType="number-pad"
              accessibilityLabel={t('settings.stepsPerMinute')}
              placeholder={t('setup.conversionCustom')}
              value={draft.stepsText}
              onChangeText={value => setDraft(current => ({ ...current, stepsText: value }))}
            />
          ) : null}

          <AppText variant="bodyStrong" style={styles.groupGap}>
            {t('settings.metersPerMinute')}
          </AppText>
          <View style={styles.presets} accessibilityRole="radiogroup">
            {METERS_MINUTE_PRESETS.map(value => (
              <PresetChip
                key={`meters-${value}`}
                label={String(value)}
                selected={Number(draft.metersText) === value}
                onPress={() => setDraft(current => ({ ...current, metersText: String(value) }))}
              />
            ))}
          </View>
          {customConversion ? (
            <Field
              keyboardType="number-pad"
              accessibilityLabel={t('settings.metersPerMinute')}
              value={draft.metersText}
              onChangeText={value => setDraft(current => ({ ...current, metersText: value }))}
            />
          ) : null}

          <AppText variant="bodyStrong" style={styles.groupGap}>
            {t('settings.dailyGoal')}
          </AppText>
          <View style={styles.presets} accessibilityRole="radiogroup">
            {DAILY_GOAL_PRESETS.map(value => (
              <PresetChip
                key={`goal-${value}`}
                label={value.toLocaleString('es-ES')}
                selected={Number(draft.goalText) === value}
                onPress={() => setDraft(current => ({ ...current, goalText: String(value) }))}
              />
            ))}
          </View>
          {customConversion ? (
            <Field
              keyboardType="number-pad"
              accessibilityLabel={t('settings.dailyGoal')}
              value={draft.goalText}
              onChangeText={value => setDraft(current => ({ ...current, goalText: value }))}
            />
          ) : (
            <Pressable
              onPress={upgrade.requestUpgrade}
              accessibilityRole="button"
              accessibilityLabel={t('plus.upgradeTitle')}>
              <Muted small>{t('plus.conversionLocked')}</Muted>
            </Pressable>
          )}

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
            <View style={styles.confirm}>
              <Muted small>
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
            </View>
          ) : null}
        </Section>

        <Section title={t('settings.permissions')} caption={t('settings.permissionsHint')}>
          {!permissions.accessibility ? <SamsungAccessibilityHint /> : null}
          <PermissionRow
            title={t('settings.accessibility')}
            body={t('disclosure.a11yCard')}
            granted={permissions.accessibility}
            onPress={() => setA11yOpen(true)}
          />
          <PermissionRow
            title={t('settings.overlay')}
            body={t('disclosure.overlayShort')}
            granted={permissions.overlay}
            onPress={() => nativeAppBlock?.openOverlaySettings()}
          />
          <PermissionRow
            title={t('settings.usage')}
            body={t('disclosure.usageShort')}
            granted={permissions.usageStats}
            onPress={() => nativeAppBlock?.openUsageAccessSettings()}
          />
          <PermissionRow
            title={t('settings.motion')}
            body={t('disclosure.motionShort')}
            granted={permissions.activityRecognition || permissions.motion}
            onPress={() => {
              nativeActivity?.requestPermissions().catch(() => undefined);
            }}
          />
          <PermissionRow
            title={t('settings.alarms')}
            body={t('disclosure.alarmsShort')}
            granted={permissions.exactAlarms}
            onPress={() => nativeAppBlock?.openExactAlarmSettings()}
          />
        </Section>

        <Section title={t('settings.privacy')} caption={t('settings.privacyBody')}>
          <ListRow
            title={t('settings.openPrivacy')}
            onPress={() => navigation.navigate('Privacy' as never)}
            trailing={<Icon name="chevron" size={20} color={c.muted} />}
          />
          <ListRow
            title={t('settings.openTerms')}
            onPress={() => navigation.navigate('Terms' as never)}
            trailing={<Icon name="chevron" size={20} color={c.muted} />}
          />
        </Section>

        <Section title={t('settings.emergency')} caption={t('settings.emergencyHint')}>
          <PrimaryButton
            label={t('settings.emergency')}
            onPress={() => setEmergencyOpen(true)}
            variant="danger"
          />
        </Section>
      </KeyboardScrollView>
    </Screen>
  );
}

function PermissionRow({
  title,
  body,
  granted,
  onPress,
}: {
  title: string;
  body: string;
  granted: boolean;
  onPress: () => void;
}) {
  const { c } = useTheme();
  const styles = useStyles();
  return (
    <ListRow
      title={title}
      subtitle={body}
      onPress={granted ? undefined : onPress}
      leading={
        <View style={[styles.permMark, granted ? styles.permOk : styles.permMissing]}>
          <Icon
            name={granted ? 'check' : 'alert'}
            size={16}
            color={granted ? c.bg : c.ink}
            strokeWidth={2.2}
          />
        </View>
      }
      trailing={
        granted ? (
          <Muted small>{t('setup.granted')}</Muted>
        ) : (
          <AppText variant="caption" style={styles.permCta}>
            {t('setup.openSettings')}
          </AppText>
        )
      }
    />
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.lg - 4,
    paddingBottom: spacing.xxl,
  },
  grow: {
    flex: 1,
  },
  plan: {
    gap: spacing.md,
  },
  planHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  groupGap: {
    marginTop: spacing.sm,
  },
  confirm: {
    gap: spacing.sm,
  },
  permMark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permOk: {
    backgroundColor: c.ink,
  },
  permMissing: {
    backgroundColor: c.accentSoft,
  },
  permCta: {
    textDecorationLine: 'underline',
  },
}));
