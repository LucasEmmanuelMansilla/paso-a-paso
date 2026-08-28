import React from 'react';
import { Card, Muted, PrimaryButton } from '../../components/ui';
import { SETUP_STEP_INDEX } from '../../domain/setupGate';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { SetupFrame } from './SetupFrame';

export function SetupWelcomeScreen() {
  const confirmWelcome = useOnboardingStore(s => s.confirmWelcome);

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.welcome}
      title={t('setup.welcomeTitle')}
      body={t('setup.welcomeBody')}
      footer={
        <PrimaryButton label={t('setup.welcomeContinue')} onPress={confirmWelcome} />
      }>
      <Card>
        <Muted>{t('setup.welcomeApps')}</Muted>
        <Muted>{t('setup.welcomeSchedule')}</Muted>
        <Muted>{t('setup.welcomeConversion')}</Muted>
        <Muted>{t('setup.welcomePerms')}</Muted>
        <Muted>{t('setup.welcomePrivacy')}</Muted>
      </Card>
    </SetupFrame>
  );
}
