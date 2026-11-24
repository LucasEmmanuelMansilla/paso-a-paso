import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'today'
  | 'apps'
  | 'activity'
  | 'schedule'
  | 'settings'
  | 'check'
  | 'chevron'
  | 'back'
  | 'up'
  | 'down'
  | 'plus'
  | 'minus'
  | 'lock'
  | 'unlock'
  | 'close'
  | 'alert'
  | 'shield'
  | 'walk'
  | 'star'
  | 'search';

type Props = {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
};

/** Íconos de trazo, 24×24, misma línea que el dial. */
export function Icon({ name, size = 22, color, strokeWidth = 1.7 }: Props) {
  const s = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {render(name, s, color)}
    </Svg>
  );
}

function render(
  name: IconName,
  s: {
    stroke: string;
    strokeWidth: number;
    strokeLinecap: 'round';
    strokeLinejoin: 'round';
    fill: string;
  },
  color: string,
) {
  switch (name) {
    case 'today':
      return (
        <>
          <Circle cx={12} cy={12} r={8.5} {...s} />
          <Path d="M12 7.5V12l3 2" {...s} />
        </>
      );
    case 'apps':
      return (
        <>
          <Rect x={4} y={4} width={6.5} height={6.5} rx={1.8} {...s} />
          <Rect x={13.5} y={4} width={6.5} height={6.5} rx={1.8} {...s} />
          <Rect x={4} y={13.5} width={6.5} height={6.5} rx={1.8} {...s} />
          <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={1.8} {...s} />
        </>
      );
    case 'activity':
      return <Path d="M5 19v-6M10 19V7M15 19v-9M20 19V4" {...s} />;
    case 'schedule':
      return (
        <>
          <Rect x={4} y={5.5} width={16} height={14} rx={2.5} {...s} />
          <Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...s} />
        </>
      );
    case 'settings':
      return (
        <>
          <Path d="M4 8h9M17 8h3M4 16h3M11 16h9" {...s} />
          <Circle cx={15} cy={8} r={2} {...s} />
          <Circle cx={9} cy={16} r={2} {...s} />
        </>
      );
    case 'check':
      return <Path d="M5 12.5l4.2 4.2L19 7" {...s} />;
    case 'chevron':
      return <Path d="M9.5 6l6 6-6 6" {...s} />;
    case 'back':
      return <Path d="M14.5 6l-6 6 6 6" {...s} />;
    case 'up':
      return <Path d="M6 14.5l6-6 6 6" {...s} />;
    case 'down':
      return <Path d="M6 9.5l6 6 6-6" {...s} />;
    case 'plus':
      return <Path d="M12 5v14M5 12h14" {...s} />;
    case 'minus':
      return <Path d="M5 12h14" {...s} />;
    case 'close':
      return <Path d="M6 6l12 12M18 6L6 18" {...s} />;
    case 'lock':
      return (
        <>
          <Rect x={5} y={10.5} width={14} height={9.5} rx={2.2} {...s} />
          <Path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" {...s} />
        </>
      );
    case 'unlock':
      return (
        <>
          <Rect x={5} y={10.5} width={14} height={9.5} rx={2.2} {...s} />
          <Path d="M8.5 10.5V8a3.5 3.5 0 016.8-1.2" {...s} />
        </>
      );
    case 'alert':
      return (
        <>
          <Circle cx={12} cy={12} r={8.5} {...s} />
          <Path d="M12 7.8v5" {...s} />
          <Circle cx={12} cy={16.2} r={0.9} fill={color} />
        </>
      );
    case 'shield':
      return (
        <>
          <Path d="M12 3.5l7 2.8v5.2c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6.3l7-2.8z" {...s} />
          <Path d="M9 12l2.2 2.2L15.5 10" {...s} />
        </>
      );
    case 'walk':
      return (
        <>
          <Circle cx={13} cy={4.8} r={1.8} {...s} />
          <Path d="M10.5 21l2-6-2.5-2.5 1-5 3.5 3 3 1M10 8.5L7 10v3.5M12.5 15l2.5 2v4" {...s} />
        </>
      );
    case 'search':
      return (
        <>
          <Circle cx={11} cy={11} r={6.5} {...s} />
          <Path d="M16 16l4 4" {...s} />
        </>
      );
    case 'star':
      return (
        <Path
          d="M12 4l2.3 4.9 5.2.6-3.9 3.6 1.1 5.2L12 15.6l-4.7 2.7 1.1-5.2L4.5 9.5l5.2-.6L12 4z"
          {...s}
        />
      );
  }
}
