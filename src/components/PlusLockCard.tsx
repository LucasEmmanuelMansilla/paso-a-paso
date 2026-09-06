import React from 'react';
import { StyleSheet } from 'react-native';
import { Card, GhostButton, Muted, Title } from './ui';
import { useUpgradePlanModal } from './UpgradePlanModal';
import { t } from '../i18n';
import { spacing } from '../theme';

export function PlusLockCard({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  const upgrade = useUpgradePlanModal();
  return (
    <>
      {upgrade.modal}
      <Card>
        <Title style={styles.title}>{title}</Title>
        <Muted>{body}</Muted>
        <GhostButton
          label={t('plus.unlockCta')}
          onPress={upgrade.requestUpgrade}
          style={styles.cta}
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 18,
  },
  cta: {
    marginTop: spacing.sm,
  },
});
