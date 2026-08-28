import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Muted, PrimaryButton } from '../../components/ui';
import { isAppsConfigured } from '../../domain/setupGate';
import { nativeAppBlock } from '../../infrastructure/native/modules';
import { enableSystem } from '../../application/runtime';
import { t } from '../../i18n';
import { useAppsStore } from '../../stores/appsStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { spacing } from '../../theme';
import { AppPickerList } from '../AppPickerScreen';
import { SetupFrame } from './SetupFrame';

export function SetupAppsScreen() {
  const apps = useAppsStore(s => s.apps);
  const confirmApps = useOnboardingStore(s => s.confirmApps);
  const unconfirmSchedule = useOnboardingStore(s => s.unconfirmSchedule);
  const canContinue = isAppsConfigured(apps);
  const selected = apps.filter(app => app.enabled).length;

  return (
    <SetupFrame
      step={2}
      title={t('setup.appsTitle')}
      body={t('setup.appsBody')}
      onBack={unconfirmSchedule}
      footer={
        <>
          <Muted>
            {canContinue
              ? t('setup.appsSelected', { count: selected })
              : t('setup.appsNeedOne')}
          </Muted>
          <PrimaryButton
            label={t('setup.appsContinue')}
            disabled={!canContinue}
            onPress={() => {
              confirmApps();
              if (!nativeAppBlock) {
                enableSystem(true).catch(() => undefined);
              }
            }}
          />
        </>
      }>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppPickerList />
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
