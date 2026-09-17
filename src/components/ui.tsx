import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, type } from '../theme';

export function Screen({
  children,
  style,
  safeTop = true,
  safeBottom = false,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  safeTop?: boolean;
  safeBottom?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: spacing.lg + (safeTop ? insets.top : 0),
          paddingBottom: safeBottom ? insets.bottom + spacing.sm : 0,
          paddingLeft: spacing.lg + insets.left,
          paddingRight: spacing.lg + insets.right,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function AppText({
  variant = 'body',
  color,
  style,
  ...props
}: TextProps & {
  variant?: keyof typeof type;
  color?: string;
}) {
  return (
    <Text
      {...props}
      style={[type[variant], { color: color ?? colors.ink }, style]}
    />
  );
}

export function Title({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[type.title, { color: colors.ink }, style]}>{children}</Text>
  );
}

export function Muted({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[type.body, { color: colors.muted }, style]}>{children}</Text>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <Text style={[type.caption, styles.eyebrow]}>{children}</Text>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  return (
    <View style={[styles.card, padded ? styles.cardPad : null, style]}>{children}</View>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card style={styles.statCard}>
      <Text style={[type.caption, { color: colors.muted }]}>{label}</Text>
      <Text style={[type.subtitle, { color: colors.ink, marginTop: 6 }]}>{value}</Text>
      {hint ? (
        <Text style={[type.body, { color: colors.muted, marginTop: 4, fontSize: 13 }]}>{hint}</Text>
      ) : null}
    </Card>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${width}%` }]} />
    </View>
  );
}

export function ProgressRing({
  value,
  children,
  size = 168,
}: {
  value: number;
  children: React.ReactNode;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View style={[styles.ringOuter, { width: size, height: size, borderRadius: size / 2 }]}>
      <View
        style={[
          styles.ringTrack,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      />
      <View
        style={[
          styles.ringFill,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: colors.accent,
            opacity: 0.25 + clamped / 133,
          },
        ]}
      />
      <View style={styles.ringInner}>{children}</View>
    </View>
  );
}

export function PrimaryButton({
  label,
  variant = 'primary',
  disabled,
  ...props
}: PressableProps & { label: string; variant?: 'primary' | 'warn' | 'ghost' | 'soft' }) {
  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? styles.primaryButton : null,
        variant === 'warn' ? styles.warnButton : null,
        variant === 'ghost' ? styles.ghostButton : null,
        variant === 'soft' ? styles.softButton : null,
        pressed ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}>
      <Text
        style={[
          type.button,
          variant === 'primary' || variant === 'warn'
            ? styles.primaryLabel
            : styles.ghostLabel,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function GhostButton({
  label,
  ...props
}: PressableProps & { label: string }) {
  return <PrimaryButton {...props} label={label} variant="ghost" />;
}

export function Chip({
  label,
  tone = 'muted',
}: {
  label: string;
  tone?: 'muted' | 'accent' | 'warn';
}) {
  const palette = {
    muted: { bg: colors.cardHigh, fg: colors.muted },
    accent: { bg: colors.accentSoft, fg: colors.accent },
    warn: { bg: '#3A2A14', fg: colors.warn },
  }[tone];
  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }]}>
      <Text style={[type.caption, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  trailing,
}: {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <View style={styles.listRow}>
      <View style={styles.grow}>
        <Text style={[type.subtitle, { fontSize: 16, color: colors.ink }]}>{title}</Text>
        {subtitle ? (
          <Text style={[type.body, { color: colors.muted, marginTop: 2 }]}>{subtitle}</Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}

export function SwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      trailing={
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ true: colors.accent, false: colors.line }}
          thumbColor={colors.ink}
        />
      }
    />
  );
}

export function Field({
  style,
  ...props
}: TextInputProps & { style?: StyleProp<ViewStyle> }) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={[styles.field, style]}
      multiline={true}
    />
  );
}

const markTone = {
  muted: { border: colors.line, bg: colors.cardHigh },
  accent: { border: colors.accent, bg: colors.accentSoft },
  warn: { border: colors.warn, bg: '#3A2A14' },
} as const;

export function AppModal({
  visible,
  onClose,
  onAction,
  eyebrow,
  chip,
  chipTone = 'warn',
  markLabel,
  title,
  body,
  actionLabel,
  closeLabel,
}: {
  visible: boolean;
  onClose: () => void;
  onAction?: () => void;
  eyebrow?: string;
  chip?: string;
  chipTone?: 'muted' | 'accent' | 'warn';
  markLabel?: string;
  title: string;
  body: string;
  actionLabel: string;
  closeLabel?: string;
}) {
  const mark = markTone[chipTone];
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeLabel ?? actionLabel}
        />
        <View style={styles.modalDialog} accessibilityViewIsModal>
          <Card>
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            {markLabel ? (
              <View
                style={[
                  styles.modalMark,
                  { borderColor: mark.border, backgroundColor: mark.bg },
                ]}>
                <Text style={[styles.modalMarkLabel, { color: mark.border }]}>
                  {markLabel}
                </Text>
              </View>
            ) : null}
            {chip ? <Chip label={chip} tone={chipTone} /> : null}
            <Title>{title}</Title>
            <Muted>{body}</Muted>
            <PrimaryButton
              label={actionLabel}
              onPress={() => {
                onAction?.();
                onClose();
              }}
            />
            {closeLabel ? <GhostButton label={closeLabel} onPress={onClose} /> : null}
          </Card>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  eyebrow: {
    color: colors.accent,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  cardPad: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    minHeight: 92,
  },
  track: {
    height: 8,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    backgroundColor: colors.accent,
    borderRadius: radius.full,
  },
  ringOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  ringTrack: {
    position: 'absolute',
    borderWidth: 10,
    borderColor: colors.accentSoft,
  },
  ringFill: {
    position: 'absolute',
    borderWidth: 10,
  },
  ringInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    borderRadius: radius.full,
    paddingVertical: 16,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryButton: {
    backgroundColor: colors.accent,
  },
  warnButton: {
    backgroundColor: colors.warn,
  },
  ghostButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.line,
  },
  softButton: {
    backgroundColor: colors.cardHigh,
  },
  primaryLabel: {
    color: colors.accentFg,
  },
  ghostLabel: {
    color: colors.accent,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  grow: {
    flex: 1,
  },
  field: {
    backgroundColor: colors.cardHigh,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.45,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7, 10, 8, 0.82)',
  },
  modalDialog: {
    zIndex: 1,
  },
  modalMark: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    borderWidth: 2,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  modalMarkLabel: {
    ...type.subtitle,
    fontWeight: '800',
  },
});
