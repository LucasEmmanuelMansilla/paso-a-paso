import React, { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatTimeMinutes, maskClockInput, parseTimeMinutes } from '../domain/format';
import { fonts } from '../theme';
import { useKeyboardScroll } from './KeyboardScrollView';
import { AppText, Field } from './ui';

export function TimeField({
  minutes,
  allowEmpty = false,
  placeholder,
  isAllowed,
  invalidMessage,
  onCommit,
  label,
}: {
  label?: string;
  minutes: number | null;
  allowEmpty?: boolean;
  placeholder?: string;
  isAllowed?: (minutes: number) => boolean;
  invalidMessage: string;
  onCommit: (minutes: number | null) => void;
}) {
  const keyboardScroll = useKeyboardScroll();
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const formatted = minutes == null ? '' : formatTimeMinutes(minutes);
  const [text, setText] = useState(formatted);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textRef = useRef(text);
  textRef.current = text;

  useEffect(() => {
    if (!focused) {
      textRef.current = formatted;
      setText(formatted);
    }
  }, [formatted, focused]);

  const accepts = (value: number) => !isAllowed || isAllowed(value);

  return (
    <View ref={anchorRef} collapsable={false} style={styles.root}>
      {label ? (
        <AppText variant="caption" tone="muted" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <Field
        accessibilityLabel={label}
        style={styles.input}
        value={text}
        placeholder={placeholder}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={5}
        onFocus={() => {
          setFocused(true);
          keyboardScroll?.ensureVisible(anchorRef.current);
        }}
        onBlur={() => {
          setFocused(false);
          const current = textRef.current;
          if (allowEmpty && current.trim() === '') {
            setError(null);
            onCommit(null);
            textRef.current = '';
            setText('');
            return;
          }
          const parsed = parseTimeMinutes(current);
          if (parsed != null && accepts(parsed)) {
            const next = formatTimeMinutes(parsed);
            textRef.current = next;
            setText(next);
            setError(null);
            return;
          }
          if (parsed != null && !accepts(parsed)) {
            setError(invalidMessage);
          } else {
            setError(null);
          }
          textRef.current = formatted;
          setText(formatted);
        }}
        onChangeText={raw => {
          const next = maskClockInput(raw, textRef.current);
          textRef.current = next;
          setText(next);
          if (allowEmpty && next === '') {
            setError(null);
            onCommit(null);
            return;
          }
          const parsed = parseTimeMinutes(next);
          if (parsed == null) {
            return;
          }
          if (!accepts(parsed)) {
            setError(invalidMessage);
            return;
          }
          setError(null);
          onCommit(parsed);
        }}
      />
      {error ? (
        <AppText variant="small" tone="danger" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  label: {
    marginBottom: 6,
  },
  input: {
    fontFamily: fonts.figure,
    fontSize: 30,
    lineHeight: 36,
    paddingVertical: 8,
    fontVariant: ['tabular-nums'],
  },
  error: {
    marginTop: 6,
  },
});
