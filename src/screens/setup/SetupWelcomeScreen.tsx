import React from 'react';
import { ScrollView, View } from 'react-native';
import { AppText, Muted, PrimaryButton } from '../../components/ui';
import { LogoMark } from '../../components/Logo';
import { SETUP_STEP_INDEX } from '../../domain/setupGate';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { makeStyles, spacing } from '../../theme';
import { SetupFrame } from './SetupFrame';

const STEPS = [
  'setup.welcomeApps',
  'setup.welcomeSchedule',
  'setup.welcomeConversion',
  'setup.welcomePerms',
] as const;

export function SetupWelcomeScreen() {
  const confirmWelcome = useOnboardingStore(s => s.confirmWelcome);
  const styles = useStyles();

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.welcome}
      title={t('setup.welcomeTitle')}
      body={t('setup.welcomeBody')}
      hero={<LogoMark size={56} />}
      footer={
        <>
          <Muted small>{t('setup.welcomePrivacy')}</Muted>
          <PrimaryButton label={t('setup.welcomeContinue')} onPress={confirmWelcome} />
        </>
      }>
      <ScrollView showsVerticalScrollIndicator={false}>
        {STEPS.map((key, index) => (
          <View key={key} style={[styles.step, index > 0 ? styles.rule : null]}>
            <AppText variant="figure" tone="muted" style={styles.number}>
              {index + 1}
            </AppText>
            <AppText variant="body" style={styles.text}>
              {t(key)}
            </AppText>
          </View>
        ))}
      </ScrollView>
    </SetupFrame>
  );
}

const useStyles = makeStyles(c => ({
  step: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    alignItems: 'flex-start',
  },
  rule: {
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  number: {
    width: 22,
    fontSize: 24,
    lineHeight: 24,
  },
  text: {
    flex: 1,
  },
}));
