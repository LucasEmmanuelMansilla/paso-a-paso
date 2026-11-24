import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme';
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
