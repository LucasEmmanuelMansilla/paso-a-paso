import React from 'react';
import { Icon, type IconName } from '../components/icons';

const ICONS: Record<string, IconName> = {
  Hoy: 'today',
  Apps: 'apps',
  Actividad: 'activity',
  Horarios: 'schedule',
  Ajustes: 'settings',
};

export function TabIcon({
  name,
  color,
  size,
  focused,
}: {
  name: string;
  color: string;
  size: number;
  focused?: boolean;
}) {
  return (
    <Icon
      name={ICONS[name] ?? 'today'}
      color={color}
      size={Math.min(size, 24)}
      strokeWidth={focused ? 2.1 : 1.7}
    />
  );
}
