import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { fonts, useTheme } from '../theme';
import { t } from '../i18n';

/** La marca: una esfera con una sola aguja ámbar, a las dos en punto. */
export function LogoMark({ size = 44 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel={t('app.name')}>
      <Circle cx={24} cy={24} r={19} fill="none" stroke={c.ink} strokeWidth={2.6} />
      <Path d="M24 6.5v4" stroke={c.ink} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M24 24 36.5 16.8" stroke={c.accent} strokeWidth={3.6} strokeLinecap="round" />
      <Circle cx={24} cy={24} r={3.2} fill={c.ink} />
    </Svg>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <View style={styles.row} accessibilityRole="header">
      <LogoMark size={size * 1.25} />
      <Text style={[styles.text, { color: c.ink, fontSize: size, lineHeight: size * 1.2 }]}>
        {t('app.wordmark')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    fontFamily: fonts.condensed,
  },
});
