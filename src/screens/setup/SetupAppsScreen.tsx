import React from 'react';
import { ScrollView } from 'react-native';
import { Muted, PrimaryButton } from '../../components/ui';
import { isAppsConfigured, SETUP_STEP_INDEX } from '../../domain/setupGate';
import { t } from '../../i18n';
import { useAppsStore } from '../../stores/appsStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { makeStyles, spacing } from '../../theme';
import { AppPickerList, usePickerCount } from '../AppPickerScreen';
import { SetupFrame } from './SetupFrame';

export function SetupAppsScreen() {
  const apps = useAppsStore(s => s.apps);
  const confirmApps = useOnboardingStore(s => s.confirmApps);
  const unconfirmWelcome = useOnboardingStore(s => s.unconfirmWelcome);
  const canContinue = isAppsConfigured(apps);
  const count = usePickerCount();
  const styles = useStyles();
  const note = canContinue ? count : t('setup.appsNeedOne');

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.apps}
      title={t('setup.appsTitle')}
      onBack={unconfirmWelcome}
      footer={
        <>
          {note ? (
            <Muted small style={styles.center}>
              {note}
            </Muted>
          ) : null}
          <PrimaryButton
            label={t('common.continue')}
            disabled={!canContinue}
            onPress={confirmApps}
          />
        </>
      }>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <AppPickerList offerUpgrade={false} />
      </ScrollView>
    </SetupFrame>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  center: {
    textAlign: 'center',
  },
}));
