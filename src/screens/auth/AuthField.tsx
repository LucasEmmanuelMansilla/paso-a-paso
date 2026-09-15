import React, { useLayoutEffect, useRef } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, type } from '../../theme';

export function AuthField({
  icon,
  label,
  trailing,
  style,
  secureTextEntry,
  onBlur,
  onFocus,
  ...props
}: TextInputProps & {
  icon: React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
}) {
  const inputRef = useRef<TextInput>(null);
  const restoreFocus = useRef(false);

  useLayoutEffect(() => {
    if (!restoreFocus.current) {
      return;
    }
    restoreFocus.current = false;
    inputRef.current?.focus();
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [secureTextEntry]);

  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldShell}>
        {icon}
        <TextInput
          placeholderTextColor={colors.muted}
          {...props}
          ref={inputRef}
          secureTextEntry={secureTextEntry}
          onFocus={event => {
            onFocus?.(event);
          }}
          onBlur={event => {
            onBlur?.(event);
          }}
          style={[styles.input, style]}
        />
        {trailing ? (
          <View
            onTouchStart={() => {
              restoreFocus.current = true;
              inputRef.current?.focus();
            }}>
            {trailing}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    ...type.caption,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  fieldShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.cardHigh,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  input: {
    flex: 1,
    color: colors.ink,
    fontSize: 16,
    paddingVertical: 12,
  },
});
