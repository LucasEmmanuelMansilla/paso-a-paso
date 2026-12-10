import React, { useCallback, useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  AppText,
  Display,
  Footer,
  Icon,
  Muted,
  PrimaryButton,
  Screen,
} from '../components/ui';
import {
  catalogWithPrices,
  purchasePlan,
  refreshBilling,
} from '../application/billing';
import { track } from '../application/analytics';
import { useEntitlement } from '../hooks/useEntitlement';
import { useBillingStore } from '../stores/billingStore';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';

const BENEFITS = [
  'plus.benefitApps',
  'plus.benefitSchedule',
  'plus.benefitHistory',
  'plus.benefitNumbers',
] as const;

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

  // El origen sale de la pantalla anterior del screen_view (analitica-uso RF-02).
  useEffect(() => {
    track({ name: 'paywall_view' });
  }, []);

  const busy = loading || purchasing;
  const hasPlus =
    plusActive ||
    entitlement.source === 'plus' ||
    entitlement.source === 'unmanaged';
  const selected =
    plans.find(plan => plan.id === selectedId) ??
    plans.find(plan => plan.featured) ??
    plans[0];

  return (
    <Screen safeTop={false} safeBottom>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <Display>{hasPlus ? t('plus.activeTitle') : t('plus.title')}</Display>
          <View style={styles.benefits}>
            {BENEFITS.map(key => (
              <View key={key} style={styles.benefit}>
                <Icon name="check" size={18} color={c.ink} strokeWidth={2.2} />
                <AppText style={styles.grow}>{t(key)}</AppText>
              </View>
            ))}
          </View>
        </View>

        {hasPlus ? (
          <Muted>{t('plus.activeBody')}</Muted>
        ) : (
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
                  ]}
                >
                  <View style={styles.grow}>
                    <AppText variant="subtitle">{plan.title}</AppText>
                    {plan.featured ? (
                      <AppText variant="caption" tone="accentText">
                        {t('plus.recommended')}
                      </AppText>
                    ) : null}
                  </View>
                  {plan.price ? (
                    <AppText variant="figure" style={styles.price}>
                      {plan.price}
                    </AppText>
                  ) : null}
                  <Muted small>{plan.period}</Muted>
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
        {products.length === 0 && !loading && !hasPlus ? (
          <Muted small>{t('plus.catalogHint')}</Muted>
        ) : null}
      </ScrollView>
      {hasPlus || !selected ? null : (
        <Footer>
          <PrimaryButton
            label={busy ? t('plus.working') : selected.cta}
            disabled={busy}
            onPress={() => {
              purchasePlan(selected.productId).catch(() => undefined);
            }}
          />
          <Muted small style={styles.center}>
            {t('plus.legal')}
          </Muted>
        </Footer>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.lg,
  },
  intro: {
    gap: spacing.md,
  },
  benefits: {
    gap: spacing.sm,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  plans: {
    gap: spacing.sm,
  },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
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
  grow: {
    flex: 1,
  },
  price: {
    fontSize: 24,
    lineHeight: 26,
  },
  center: {
    textAlign: 'center',
  },
}));
