import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Card,
  Chip,
  GhostButton,
  Muted,
  PrimaryButton,
  Screen,
  Title,
} from '../components/ui';
import { catalogWithPrices, purchasePlan, refreshBilling, restorePurchases } from '../application/billing';
import { useEntitlement } from '../hooks/useEntitlement';
import { useBillingStore } from '../stores/billingStore';
import { t } from '../i18n';
import { colors, spacing, type } from '../theme';

export function PaywallScreen() {
  const entitlement = useEntitlement();
  const loading = useBillingStore(s => s.loading);
  const purchasing = useBillingStore(s => s.purchasing);
  const error = useBillingStore(s => s.error);
  const plusActive = useBillingStore(s => s.plusActive);
  const products = useBillingStore(s => s.products);
  const plans = catalogWithPrices();

  useFocusEffect(
    useCallback(() => {
      refreshBilling().catch(() => undefined);
    }, []),
  );

  const busy = loading || purchasing;

  return (
    <Screen safeTop={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Chip
          label={
            entitlement.source === 'trial'
              ? t('plus.chipTrial', { days: entitlement.trialDaysLeft })
              : t('plus.chipFree')
          }
          tone="accent"
        />
        <Title>{t('plus.title')}</Title>
        <Muted>{t('plus.subtitle')}</Muted>
        <Card>
          <Muted>{t('plus.includedTitle')}</Muted>
          <Muted>{t('plus.includedFree')}</Muted>
        </Card>
        <Card>
          <Muted>{t('plus.plusTitle')}</Muted>
          <Muted>{t('plus.includedPlus')}</Muted>
        </Card>
        {plusActive ? (
          <Card>
            <Chip label={t('plus.activeChip')} tone="accent" />
            <Title>{t('plus.activeTitle')}</Title>
            <Muted>{t('plus.activeBody')}</Muted>
          </Card>
        ) : (
          plans.map(plan => (
            <Card key={plan.id} style={plan.featured ? styles.featured : undefined}>
              <View style={styles.planHead}>
                <Text style={styles.planTitle}>{plan.title}</Text>
                {plan.featured ? <Chip label={t('plus.recommended')} tone="accent" /> : null}
              </View>
              <Text style={styles.price}>{plan.price}</Text>
              <Muted>{plan.subtitle}</Muted>
              <PrimaryButton
                label={busy ? t('plus.working') : t('plus.subscribe')}
                disabled={busy}
                onPress={() => {
                  purchasePlan(plan.productId).catch(() => undefined);
                }}
              />
            </Card>
          ))
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {products.length === 0 && !loading ? (
          <Muted>{t('plus.catalogHint')}</Muted>
        ) : null}
        <GhostButton
          label={t('plus.restore')}
          disabled={busy}
          onPress={() => {
            restorePurchases().catch(() => undefined);
          }}
        />
        <Muted>{t('plus.legal')}</Muted>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 48,
  },
  featured: {
    borderWidth: 1,
    borderColor: colors.accent,
  },
  planHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  planTitle: {
    ...type.subtitle,
    color: colors.ink,
    flex: 1,
  },
  price: {
    ...type.title,
    fontSize: 22,
    color: colors.accent,
  },
  error: {
    color: colors.danger,
  },
});
