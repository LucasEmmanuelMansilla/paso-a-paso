import React from 'react';
import { View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { fonts, useTheme } from '../theme';
import { formatSteps } from '../domain/format';

const DAY_INITIALS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

/**
 * Pasos de los últimos 7 días. Hoy va en tinta con la punta ámbar; la línea
 * punteada es el objetivo diario. Un día sin registro queda vacío.
 */
export function WeekChart({
  steps,
  goal,
  todayWeekday,
  accessibilityLabel,
}: {
  steps: number[];
  goal: number;
  todayWeekday: number;
  accessibilityLabel: string;
}) {
  const { c } = useTheme();
  const width = 320;
  const height = 150;
  const top = 14;
  const bottom = 24;
  const plotH = height - top - bottom;
  const max = Math.max(goal, ...steps, 1);
  const slot = width / steps.length;
  const barW = Math.min(26, slot * 0.5);
  const y = (value: number) => top + plotH - (value / max) * plotH;
  const goalY = y(goal);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {goal > 0 ? (
          <>
            <Line
              x1={0}
              x2={width}
              y1={goalY}
              y2={goalY}
              stroke={c.muted}
              strokeWidth={1}
              strokeDasharray="3 4"
            />
            <SvgText
              x={width}
              y={goalY - 4}
              fill={c.muted}
              fontSize={10}
              fontFamily={fonts.medium}
              textAnchor="end">
              {formatSteps(goal)}
            </SvgText>
          </>
        ) : null}
        <Line x1={0} x2={width} y1={top + plotH} y2={top + plotH} stroke={c.line} strokeWidth={1} />
        {steps.map((value, index) => {
          const isToday = index === steps.length - 1;
          const x = slot * index + (slot - barW) / 2;
          const barTop = y(value);
          const h = Math.max(2, top + plotH - barTop);
          const weekday = (todayWeekday - (steps.length - 1 - index) + 70) % 7;
          return (
            <React.Fragment key={index}>
              {value > 0 ? (
                <Rect
                  x={x}
                  y={top + plotH - h}
                  width={barW}
                  height={h}
                  rx={3}
                  fill={isToday ? c.ink : c.tick}
                />
              ) : null}
              {isToday && value > 0 ? (
                <Rect x={x} y={top + plotH - h} width={barW} height={3} rx={1.5} fill={c.accent} />
              ) : null}
              <SvgText
                x={x + barW / 2}
                y={height - 6}
                fill={isToday ? c.ink : c.muted}
                fontSize={11}
                fontFamily={isToday ? fonts.semibold : fonts.regular}
                textAnchor="middle">
                {DAY_INITIALS[weekday]}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}
