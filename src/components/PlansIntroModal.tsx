import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card, Chip, GhostButton, Muted, PrimaryButton, Title } from './ui';
import { PlanCompare } from './PlanCompare';
import { useEntitlement } from '../hooks/useEntitlement';
import { useBillingStore } from '../stores/billingStore';
import { usePermissionPromptStore } from '../stores/permissionPromptStore';
import { t } from '../i18n';
import { spacing } from '../theme';

export function PlansIntroModal() {
  const navigation = useNavigation();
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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={close}>
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t('plus.introUnderstood')}
        />
        <View style={styles.dialog} accessibilityViewIsModal>
          <Card>
            <Chip label={t('plus.introChip')} tone="accent" />
            <Title>{t('plus.introTitle')}</Title>
            <ScrollView
              style={{ maxHeight: height * 0.52 }}
              contentContainerStyle={styles.scroll}
              showsVerticalScrollIndicator={false}>
              <Muted>{t('plus.introLead')}</Muted>
              <Muted>
                {entitlement.source === 'trial'
                  ? t('plus.introTrial', { days: entitlement.trialDaysLeft })
                  : t('plus.introFree')}
              </Muted>
              <Muted>{t('plus.compareTitle')}</Muted>
              <PlanCompare />
            </ScrollView>
            <PrimaryButton label={t('plus.introUnderstood')} onPress={close} />
            <GhostButton
              label={t('plus.seePlans')}
              onPress={() => {
                close();
                navigation.navigate('Paywall' as never);
              }}
            />
          </Card>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7, 10, 8, 0.82)',
  },
  dialog: {
    zIndex: 1,
  },
  scroll: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
});
