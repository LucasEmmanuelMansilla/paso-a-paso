import React, { useState } from 'react';
import { View } from 'react-native';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';
import { PresetChip } from './PresetChip';
import { AppText, Field } from './ui';

/** Elegir un número entre opciones. «Otro» abre un campo; en el plan gratis avisa que es de Plus. */
export function PresetPicker({
  title,
  label,
  presets,
  text,
  onChange,
  custom,
  onLocked,
}: {
  title?: string;
  /** Qué se está eligiendo, para lectores de pantalla. */
  label: string;
  presets: readonly number[];
  text: string;
  onChange: (text: string) => void;
  /** Permite escribir otro número. */
  custom: boolean;
  /** Si se indica y `custom` es falso, muestra «Otro» con la marca de Plus. */
  onLocked?: () => void;
}) {
  const styles = useStyles();
  const value = Number(text);
  const isPreset = presets.includes(value);
  const [open, setOpen] = useState(!isPreset);
  const editing = custom && (open || !isPreset);
  return (
    <View style={styles.root}>
      {title ? (
        <AppText variant="subtitle" accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {presets.map(preset => (
          <PresetChip
            key={preset}
            label={preset.toLocaleString('es-ES')}
            selected={!editing && value === preset}
            onPress={() => {
              setOpen(false);
              onChange(String(preset));
            }}
          />
        ))}
        {custom ? (
          <PresetChip
            label={t('common.other')}
            selected={editing}
            onPress={() => setOpen(true)}
          />
        ) : onLocked ? (
          <PresetChip label={t('common.other')} selected={false} plus onPress={onLocked} />
        ) : null}
      </View>
      {editing ? (
        <Field
          keyboardType="number-pad"
          accessibilityLabel={label}
          value={text}
          onChangeText={onChange}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  root: {
    gap: spacing.sm,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
}));
