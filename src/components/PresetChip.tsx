import React from 'react';
import { Pressable, Text } from 'react-native';
import { makeStyles, radius, spacing, type } from '../theme';
import { PlusTag } from './ui';

/** Opción de un grupo de valores. La seleccionada se invierte: tinta sobre piedra. */
export function PresetChip({
  label,
  selected,
  plus,
  onPress,
}: {
  label: string;
  selected: boolean;
  /** Marca la opción como función de Paso Plus. */
  plus?: boolean;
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
      accessibilityRole={plus ? 'button' : 'radio'}
      accessibilityState={plus ? undefined : { selected, checked: selected }}>
      <Text style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>
        {label}
      </Text>
      {plus ? <PlusTag /> : null}
    </Pressable>
  );
}

const useStyles = makeStyles(c => ({
  chip: {
    flexDirection: 'row',
    gap: spacing.xs,
    minWidth: 56,
    minHeight: 44,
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
