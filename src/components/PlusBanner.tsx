import React from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card, GhostButton, Muted } from './ui';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { spacing } from '../theme';

export function PlusBanner() {
  const entitlement = useEntitlement();
  const navigation = useNavigation();

  if (entitlement.source === 'unmanaged' || entitlement.source === 'plus') {
    return null;
  }

  const body =
    entitlement.source === 'trial'
      ? t('plus.bannerTrial', { days: entitlement.trialDaysLeft })
      : t('plus.bannerFree');

  return (
    <Card>
      <Muted>{body}</Muted>
      <GhostButton
        label={t('plus.seePlans')}
        onPress={() => navigation.navigate('Paywall' as never)}
        style={styles.cta}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  cta: {
    marginTop: spacing.sm,
  },
});
