import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Card,
  Chip,
  Muted,
  PrimaryButton,
  Screen,
  Title,
} from '../components/ui';
import { PlanCompare } from '../components/PlanCompare';
import { catalogWithPrices, purchasePlan, refreshBilling } from '../application/billing';
import type { EntitlementSource } from '../domain/entitlements';
import { useEntitlement } from '../hooks/useEntitlement';
import { useBillingStore } from '../stores/billingStore';
import { t } from '../i18n';
import { colors, spacing, type } from '../theme';

function statusChip(source: EntitlementSource, trialDaysLeft: number) {
  if (source === 'plus' || source === 'unmanaged') {
    return t('plus.chipPlus');
  }
  if (source === 'trial') {
    return t('plus.chipTrial', { days: trialDaysLeft });
  }
  return t('plus.chipFree');
}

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
  const hidePlans =
    plusActive || entitlement.source === 'plus' || entitlement.source === 'unmanaged';

  return (
    <Screen safeTop={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Chip label={statusChip(entitlement.source, entitlement.trialDaysLeft)} tone="accent" />
        <Title>{hidePlans ? t('plus.activeTitle') : t('plus.title')}</Title>
        <Muted>{hidePlans ? t('plus.activeBody') : t('plus.subtitle')}</Muted>

        <Card>
          <Muted>{t('plus.compareTitle')}</Muted>
          <PlanCompare />
        </Card>

        {entitlement.source === 'trial' ? (
          <Muted>{t('plus.statusTrial', { days: entitlement.trialDaysLeft })}</Muted>
        ) : null}
        {entitlement.source === 'free' ? <Muted>{t('plus.statusFree')}</Muted> : null}

        {hidePlans ? null : (
          plans.map(plan => (
            <Card key={plan.id} style={plan.featured ? styles.featured : undefined}>
              <View style={styles.planHead}>
                <Text style={styles.planTitle}>{plan.title}</Text>
                {plan.featured ? <Chip label={t('plus.recommended')} tone="accent" /> : null}
              </View>
              <Text style={styles.price}>{plan.price}</Text>
              <Muted>{plan.period}</Muted>
              <Muted>{plan.subtitle}</Muted>
              <PrimaryButton
                label={busy ? t('plus.working') : plan.cta}
                disabled={busy}
                onPress={() => {
                  purchasePlan(plan.productId).catch(() => undefined);
                }}
              />
            </Card>
          ))
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {products.length === 0 && !loading && !hidePlans ? (
          <Muted>{t('plus.catalogHint')}</Muted>
        ) : null}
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
