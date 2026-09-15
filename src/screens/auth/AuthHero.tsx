import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Eyebrow } from '../../components/ui';
import type { AuthMode } from '../../hooks/useAuthForm';
import { t } from '../../i18n';
import { colors, spacing, type } from '../../theme';

export function AuthHero({ mode }: { mode: AuthMode }) {
  return (
    <View style={styles.hero}>
      <Image
        source={require('../../../web/favicon.png')}
        style={styles.logo}
        accessibilityIgnoresInvertColors
        accessible={false}
        importantForAccessibility="no"
      />
      <Eyebrow>{t('auth.eyebrow')}</Eyebrow>
      <Text style={styles.display}>
        {mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.sm,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 22,
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  display: {
    ...type.display,
    color: colors.ink,
    fontSize: 38,
    lineHeight: 44,
  },
});
