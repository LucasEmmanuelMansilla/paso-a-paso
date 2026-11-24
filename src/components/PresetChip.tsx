import React from 'react';
import { Pressable, Text } from 'react-native';
import { makeStyles, radius, type } from '../theme';

/** Opción de un grupo de valores. La seleccionada se invierte: tinta sobre piedra. */
export function PresetChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.chipSelected : null,
        pressed ? styles.pressed : null,
      ]}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}>
      <Text style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles(c => ({
  chip: {
    minWidth: 56,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  chipSelected: {
    backgroundColor: c.ink,
    borderColor: c.ink,
  },
  chipLabel: {
    ...type.bodyStrong,
    fontVariant: ['tabular-nums'],
    color: c.ink,
  },
  chipLabelSelected: {
    color: c.bg,
  },
  pressed: {
    opacity: 0.8,
  },
}));
