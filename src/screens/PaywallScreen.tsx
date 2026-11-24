import React, { useCallback } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppText, Chip, Display, Icon, Muted, PrimaryButton, Screen, Section } from '../components/ui';
import { PlanCompare } from '../components/PlanCompare';
import { catalogWithPrices, purchasePlan, refreshBilling } from '../application/billing';
import { useEntitlement } from '../hooks/useEntitlement';
import { useBillingStore } from '../stores/billingStore';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';

export function PaywallScreen() {
  const styles = useStyles();
  const { c } = useTheme();
  const entitlement = useEntitlement();
  const loading = useBillingStore(s => s.loading);
  const purchasing = useBillingStore(s => s.purchasing);
  const error = useBillingStore(s => s.error);
  const plusActive = useBillingStore(s => s.plusActive);
  const products = useBillingStore(s => s.products);
  const plans = catalogWithPrices();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshBilling().catch(() => undefined);
    }, []),
  );

  const busy = loading || purchasing;
  const hidePlans =
    plusActive || entitlement.source === 'plus' || entitlement.source === 'unmanaged';
  const selected =
    plans.find(plan => plan.id === selectedId) ?? plans.find(plan => plan.featured) ?? plans[0];

  return (
    <Screen safeTop={false} safeBottom>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Chip
            label={hidePlans ? t('plus.chipPlus') : t('plus.chipFree')}
            tone={hidePlans ? 'accent' : 'muted'}
          />
          <Display>{hidePlans ? t('plus.activeTitle') : t('plus.title')}</Display>
          <Muted>{hidePlans ? t('plus.activeBody') : t('plus.subtitle')}</Muted>
        </View>

        <Section title={t('plus.compareTitle')}>
          <PlanCompare />
        </Section>

        {hidePlans ? null : (
          <View style={styles.plans} accessibilityRole="radiogroup">
            {plans.map(plan => {
              const isSelected = plan.id === selected?.id;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => setSelectedId(plan.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  style={({ pressed }) => [
                    styles.plan,
                    isSelected ? styles.planSelected : null,
                    pressed ? styles.pressed : null,
                  ]}>
                  <View style={[styles.radio, isSelected ? styles.radioOn : null]}>
                    {isSelected ? <Icon name="check" size={14} color={c.bg} strokeWidth={2.6} /> : null}
                  </View>
                  <View style={styles.grow}>
                    <View style={styles.planHead}>
                      <AppText variant="subtitle">{plan.title}</AppText>
                      {plan.featured ? <Chip label={t('plus.recommended')} tone="accent" /> : null}
                    </View>
                    <Muted small>{plan.subtitle}</Muted>
                  </View>
                  <View style={styles.price}>
                    <AppText variant="figure" style={styles.priceValue}>
                      {plan.price}
                    </AppText>
                    <Muted small>{plan.period}</Muted>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {error ? (
          <AppText variant="small" tone="danger" accessibilityRole="alert">
            {error}
          </AppText>
        ) : null}
        {products.length === 0 && !loading && !hidePlans ? (
          <Muted small>{t('plus.catalogHint')}</Muted>
        ) : null}
        <Muted small>{t('plus.legal')}</Muted>
      </ScrollView>
      {hidePlans || !selected ? null : (
        <View style={styles.footer}>
          <PrimaryButton
            label={busy ? t('plus.working') : selected.cta}
            disabled={busy}
            onPress={() => {
              purchasePlan(selected.productId).catch(() => undefined);
            }}
          />
        </View>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  intro: {
    gap: spacing.sm,
  },
  plans: {
    gap: spacing.sm,
  },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: c.line,
    backgroundColor: c.surface,
  },
  planSelected: {
    borderColor: c.ink,
  },
  pressed: {
    opacity: 0.85,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: c.tick,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: {
    backgroundColor: c.ink,
    borderColor: c.ink,
  },
  grow: {
    flex: 1,
    gap: 2,
  },
  planHead: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  price: {
    alignItems: 'flex-end',
  },
  priceValue: {
    fontSize: 24,
    lineHeight: 26,
  },
  footer: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
}));
