import React from 'react';
import { StyleSheet } from 'react-native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { ScheduleForm } from '../components/ScheduleForm';
import { Screen, Title } from '../components/ui';
import { t } from '../i18n';
import { spacing } from '../theme';

export function ScheduleScreen() {
  return (
    <Screen>
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <Title>{t('schedule.title')}</Title>
        <ScheduleForm />
      </KeyboardScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 40,
  },
});
