import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Muted, PrimaryButton } from '../../components/ui';
import { isAppsConfigured, SETUP_STEP_INDEX } from '../../domain/setupGate';
import { FREE_MAX_ENABLED_APPS } from '../../domain/plans';
import { t } from '../../i18n';
import { useAppsStore } from '../../stores/appsStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { spacing } from '../../theme';
import { AppPickerList } from '../AppPickerScreen';
import { SetupFrame } from './SetupFrame';

export function SetupAppsScreen() {
  const apps = useAppsStore(s => s.apps);
  const confirmApps = useOnboardingStore(s => s.confirmApps);
  const unconfirmWelcome = useOnboardingStore(s => s.unconfirmWelcome);
  const canContinue = isAppsConfigured(apps);
  const selected = apps.filter(app => app.enabled).length;

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.apps}
      title={t('setup.appsTitle')}
      body={t('setup.appsBody')}
      onBack={unconfirmWelcome}
      footer={
        <>
          <Muted small>
            {canContinue
              ? t('setup.appsSelected', { count: selected, max: FREE_MAX_ENABLED_APPS })
              : t('setup.appsNeedOne')}
          </Muted>
          <PrimaryButton
            label={t('setup.appsContinue')}
            disabled={!canContinue}
            onPress={confirmApps}
          />
        </>
      }>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppPickerList offerUpgrade={false} />
      </ScrollView>
    </SetupFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
});
