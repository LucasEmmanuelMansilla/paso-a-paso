import React from 'react';
import { Muted, PrimaryButton } from '../../components/ui';
import { LogoMark } from '../../components/Logo';
import { SETUP_STEP_INDEX } from '../../domain/setupGate';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { makeStyles } from '../../theme';
import { SetupFrame } from './SetupFrame';

export function SetupWelcomeScreen() {
  const confirmWelcome = useOnboardingStore(s => s.confirmWelcome);
  const styles = useStyles();

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.welcome}
      title={t('setup.welcomeTitle')}
      body={t('setup.welcomeBody')}
      hero={<LogoMark size={72} />}
      footer={
        <>
          <Muted small style={styles.center}>
            {t('setup.welcomePrivacy')}
          </Muted>
          <PrimaryButton label={t('setup.welcomeContinue')} onPress={confirmWelcome} />
        </>
      }
    />
  );
}

const useStyles = makeStyles(() => ({
  center: {
    textAlign: 'center',
  },
}));
