import React from 'react';
import { StyleSheet, View } from 'react-native';

type IconProps = {
  color: string;
  size: number;
};

function IconFrame({ size, children }: { size: number; children: React.ReactNode }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </View>
  );
}

function HomeIcon({ color, size }: IconProps) {
  const roof = size * 0.78;
  return (
    <IconFrame size={size}>
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: roof / 2,
          borderRightWidth: roof / 2,
          borderBottomWidth: size * 0.28,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: color,
          marginBottom: -1,
        }}
      />
      <View
        style={{
          width: size * 0.52,
          height: size * 0.38,
          borderWidth: 2,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: 2,
          borderBottomRightRadius: 2,
        }}
      />
    </IconFrame>
  );
}

function AppsIcon({ color, size }: IconProps) {
  const cell = size * 0.28;
  const gap = size * 0.1;
  const box = {
    width: cell,
    height: cell,
    borderRadius: 2.5,
    borderWidth: 2,
    borderColor: color,
  };
  return (
    <IconFrame size={size}>
      <View style={{ gap, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap }}>
          <View style={box} />
          <View style={box} />
        </View>
        <View style={{ flexDirection: 'row', gap }}>
          <View style={box} />
          <View style={box} />
        </View>
      </View>
    </IconFrame>
  );
}

function ActivityIcon({ color, size }: IconProps) {
  const bar = (height: number) => ({
    width: 2.5,
    height: size * height,
    borderRadius: 2,
    backgroundColor: color,
    alignSelf: 'flex-end' as const,
  });
  return (
    <IconFrame size={size}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: size * 0.12, height: size * 0.72 }}>
        <View style={bar(0.42)} />
        <View style={bar(0.72)} />
        <View style={bar(0.28)} />
        <View style={bar(0.55)} />
      </View>
    </IconFrame>
  );
}

function ClockIcon({ color, size }: IconProps) {
  return (
    <IconFrame size={size}>
      <View
        style={{
          width: size * 0.78,
          height: size * 0.78,
          borderRadius: size * 0.39,
          borderWidth: 2,
          borderColor: color,
          alignItems: 'center',
        }}>
        <View
          style={{
            position: 'absolute',
            top: size * 0.14,
            width: 2,
            height: size * 0.22,
            borderRadius: 1,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: size * 0.34,
            left: size * 0.36,
            width: size * 0.2,
            height: 2,
            borderRadius: 1,
            backgroundColor: color,
          }}
        />
      </View>
    </IconFrame>
  );
}

function SettingsIcon({ color, size }: IconProps) {
  const track = {
    height: 2,
    backgroundColor: color,
    borderRadius: 1,
    width: size * 0.72,
    justifyContent: 'center' as const,
  };
  const knob = (offset: number) => ({
    width: size * 0.22,
    height: size * 0.22,
    borderRadius: size * 0.11,
    borderWidth: 2,
    borderColor: color,
    backgroundColor: color,
    marginLeft: size * offset,
  });
  return (
    <IconFrame size={size}>
      <View style={{ gap: size * 0.22 }}>
        <View style={track}>
          <View style={knob(0.08)} />
        </View>
        <View style={track}>
          <View style={knob(0.42)} />
        </View>
      </View>
    </IconFrame>
  );
}

const ICONS: Record<string, React.ComponentType<IconProps>> = {
  Hoy: HomeIcon,
  Apps: AppsIcon,
  Actividad: ActivityIcon,
  Horarios: ClockIcon,
  Ajustes: SettingsIcon,
};

export function TabIcon({ name, color, size }: IconProps & { name: string }) {
  const Icon = ICONS[name];
  if (!Icon) {
    return <View style={[styles.fallback, { width: size, height: size, borderColor: color }]} />;
  }
  return <Icon color={color} size={size} />;
}

const styles = StyleSheet.create({
  fallback: {
    borderWidth: 2,
    borderRadius: 4,
  },
});
