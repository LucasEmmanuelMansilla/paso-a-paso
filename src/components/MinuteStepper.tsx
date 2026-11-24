import React from 'react';
import { Pressable, View } from 'react-native';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';
import { AppText, Icon, Muted } from './ui';

/** Menos, la cifra y más. Se usa igual en Hoy, en el detalle de una app y en el bloqueo. */
export function MinuteStepper({
  value,
  max,
  onChange,
}: {
  value: number;
  /** Sin límite si se omite. */
  max?: number;
  onChange: (value: number) => void;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  const canLess = value > 1;
  const canMore = max == null || value < max;
  return (
    <View style={styles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('minutes.less')}
        accessibilityState={{ disabled: !canLess }}
        disabled={!canLess}
        onPress={() => onChange(value - 1)}
        style={({ pressed }) => [
          styles.button,
          pressed ? styles.pressed : null,
          canLess ? null : styles.disabled,
        ]}>
        <Icon name="minus" size={22} color={c.ink} strokeWidth={2} />
      </Pressable>
      <View
        style={styles.value}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${value} ${t('minutes.unit')}`}>
        <AppText variant="figure">{value}</AppText>
        <Muted small>{t('minutes.unit')}</Muted>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('minutes.more')}
        accessibilityState={{ disabled: !canMore }}
        disabled={!canMore}
        onPress={() => onChange(value + 1)}
        style={({ pressed }) => [
          styles.button,
          pressed ? styles.pressed : null,
          canMore ? null : styles.disabled,
        ]}>
        <Icon name="plus" size={22} color={c.ink} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles(c => ({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  button: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: c.sunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.35,
  },
  value: {
    flex: 1,
    alignItems: 'center',
  },
}));
