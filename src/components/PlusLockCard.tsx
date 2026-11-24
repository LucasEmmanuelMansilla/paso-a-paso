import React from 'react';
import { View } from 'react-native';
import { AppText, Icon, Muted, TextButton } from './ui';
import { useUpgradePlanModal } from './UpgradePlanModal';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';

/** Función de Plus: se muestra como una invitación discreta, no como un muro. */
export function PlusLockCard({ title, body }: { title: string; body: string }) {
  const upgrade = useUpgradePlanModal();
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <>
      {upgrade.modal}
      <View style={styles.box}>
        <View style={styles.head}>
          <Icon name="star" size={18} color={c.ink} />
          <AppText variant="subtitle" style={styles.grow}>
            {title}
          </AppText>
        </View>
        <Muted small>{body}</Muted>
        <TextButton label={t('plus.unlockCta')} onPress={upgrade.requestUpgrade} />
      </View>
    </>
  );
}

const useStyles = makeStyles(c => ({
  box: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.line,
    borderStyle: 'dashed',
    padding: spacing.md + 2,
    gap: spacing.xs,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  grow: {
    flex: 1,
  },
}));
