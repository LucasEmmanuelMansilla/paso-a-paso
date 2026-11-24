import React from 'react';
import { StyleSheet, View } from 'react-native';
import { fonts, radius, useTheme } from '../theme';
import { AppText } from './ui';

/** Ficha con la inicial de la app. Neutra a propósito: el color queda para la aguja. */
export function AppBadge({ name, size = 36 }: { name: string; size?: number }) {
  const { c } = useTheme();
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  return (
    <View
      accessible={false}
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size > 40 ? radius.md : radius.sm,
          backgroundColor: c.sunken,
          borderColor: c.line,
        },
      ]}>
      <AppText
        style={{
          fontFamily: fonts.condensed,
          fontSize: size * 0.46,
          lineHeight: size * 0.56,
        }}>
        {initial}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
