import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Muted } from '../../components/ui';
import type { PasswordStrength } from '../../domain/passwordPolicy';
import { t } from '../../i18n';
import { colors, radius, type } from '../../theme';

export function PasswordMeter({ strength }: { strength: PasswordStrength }) {
  const level = { empty: 0, weak: 1, fair: 2, good: 3, strong: 4 }[strength];
  const tone =
    strength === 'strong' || strength === 'good'
      ? colors.accent
      : strength === 'fair'
        ? colors.warn
        : colors.danger;
  return (
    <View style={styles.meter}>
      <View style={styles.meterHeader}>
        <Muted>{t('auth.strengthLabel')}</Muted>
        <Text style={[styles.meterValue, { color: strength === 'empty' ? colors.muted : tone }]}>
          {t(`auth.strength.${strength}`)}
        </Text>
      </View>
      <View style={styles.meterTrack}>
        {[0, 1, 2, 3].map(index => (
          <View
            key={index}
            style={[
              styles.meterBar,
              index < level ? { backgroundColor: tone } : null,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  meter: {
    gap: 8,
  },
  meterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meterValue: {
    ...type.caption,
    textTransform: 'uppercase',
  },
  meterTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  meterBar: {
    flex: 1,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.line,
  },
});
