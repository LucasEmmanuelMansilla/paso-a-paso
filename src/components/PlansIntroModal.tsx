import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { GhostButton, Muted, PrimaryButton, Sheet, Title } from './ui';
import { PlanCompare } from './PlanCompare';
import { useEntitlement } from '../hooks/useEntitlement';
import { useBillingStore } from '../stores/billingStore';
import { usePermissionPromptStore } from '../stores/permissionPromptStore';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

export function PlansIntroModal() {
  const navigation = useNavigation();
  const styles = useStyles();
  const entitlement = useEntitlement();
  const seen = useBillingStore(s => s.plansIntroSeen);
  const markSeen = useBillingStore(s => s.markPlansIntroSeen);
  const permissionPromptOpen = usePermissionPromptStore(s => s.status != null);
  const { height } = useWindowDimensions();

  const visible =
    !seen &&
    !permissionPromptOpen &&
    entitlement.source !== 'plus' &&
    entitlement.source !== 'unmanaged';

  const close = () => markSeen();

  return (
    <Sheet visible={visible} onClose={close} closeLabel={t('plus.introUnderstood')}>
      <Title>{t('plus.introTitle')}</Title>
      <ScrollView
        style={{ maxHeight: height * 0.5 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Muted>{t('plus.introLead')}</Muted>
        <Muted>{t('plus.introFree')}</Muted>
        <PlanCompare />
      </ScrollView>
      <View style={styles.actions}>
        <PrimaryButton label={t('plus.introUnderstood')} onPress={close} />
        <GhostButton
          label={t('plus.seePlans')}
          onPress={() => {
            close();
            navigation.navigate('Paywall' as never);
          }}
        />
      </View>
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  scroll: {
    gap: spacing.md,
  },
  actions: {
    gap: spacing.sm,
  },
}));
