import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme';

const TICKS = 60;

/**
 * Esfera de 60 marcas. Las recorridas van en tinta, el resto en gris,
 * y una sola aguja ámbar marca dónde estás. La aguja avanza al cambiar el valor.
 */
export function Dial({
  value,
  size = 236,
  children,
  accessibilityLabel,
}: {
  /** 0–100 */
  value: number;
  size?: number;
  children?: React.ReactNode;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const on = Math.round((clamped / 100) * TICKS);
  const angle = useSharedValue(reduceMotion ? clamped * 3.6 : 0);

  useEffect(() => {
    const target = clamped * 3.6;
    angle.value = reduceMotion
      ? target
      : withTiming(target, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [angle, clamped, reduceMotion]);

  const handStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.value}deg` }],
  }));

  const ticks = useMemo(() => {
    const items = [];
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2;
      const major = i % 5 === 0;
      const r1 = 116;
      const r2 = major ? 100 : 106;
      items.push({
        key: i,
        x1: 120 + Math.sin(a) * r1,
        y1: 120 - Math.cos(a) * r1,
        x2: 120 + Math.sin(a) * r2,
        y2: 120 - Math.cos(a) * r2,
        major,
      });
    }
    return items;
  }, []);

  return (
    <View
      style={[styles.root, { width: size, height: size }]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}>
      <Svg width={size} height={size} viewBox="0 0 240 240">
        {ticks.map(tick => (
          <Line
            key={tick.key}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.key < on ? c.ink : c.tick}
            strokeWidth={tick.major ? 3 : 2}
            strokeLinecap="round"
          />
        ))}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, handStyle]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 240 240">
          <Line x1={120} y1={36} x2={120} y2={2} stroke={c.accent} strokeWidth={5} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <View style={styles.center} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignSelf: 'center',
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
