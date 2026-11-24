import React, { useState } from 'react';
import {
  Dimensions,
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
import { makeStyles, radius, spacing, type, useTheme, type Palette } from '../theme';
import { Dial } from './Dial';
import { Icon, type IconName } from './icons';

export { Dial } from './Dial';
export { Icon } from './icons';

type TextVariant = keyof typeof type;
type ColorToken = keyof Palette;

export function Screen({
  children,
  style,
  safeTop = true,
  safeBottom = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  safeTop?: boolean;
  safeBottom?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  return (
    <View
      style={[
        s.screen,
        {
          paddingTop: spacing.md + (safeTop ? insets.top : 0),
          paddingBottom: safeBottom ? insets.bottom + spacing.sm : 0,
          paddingLeft: spacing.lg - 4 + insets.left,
          paddingRight: spacing.lg - 4 + insets.right,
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
  tone,
  style,
  ...props
}: TextProps & {
  variant?: TextVariant;
  /** Color literal. Preferir `tone`. */
  color?: string;
  tone?: ColorToken;
}) {
  const { c } = useTheme();
  return (
    <Text
      {...props}
      style={[type[variant], { color: color ?? c[tone ?? 'ink'] }, style]}
    />
  );
}

export function Title({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <AppText variant="title" accessibilityRole="header" style={style}>
      {children}
    </AppText>
  );
}

export function Display({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <AppText variant="display" accessibilityRole="header" style={style}>
      {children}
    </AppText>
  );
}

export function Muted({
  children,
  style,
  small,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
  small?: boolean;
}) {
  return (
    <AppText variant={small ? 'small' : 'body'} tone="muted" style={style}>
      {children}
    </AppText>
  );
}

/** Etiqueta corta sobre un dato. En minúsculas, sin mayúsculas sostenidas. */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <AppText variant="caption" tone="muted">
      {children}
    </AppText>
  );
}

/** Superficie elevada. Usarla solo cuando el bloque es un objeto aparte. */
export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const s = useStyles();
  return <View style={[s.card, padded ? s.cardPad : null, style]}>{children}</View>;
}

/** Grupo de contenido separado por una línea fina, sin caja. */
export function Section({
  title,
  caption,
  children,
  style,
  first,
}: {
  title?: string;
  caption?: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  first?: boolean;
}) {
  const s = useStyles();
  return (
    <View style={[s.section, first ? null : s.sectionRule, style]}>
      {title ? (
        <AppText variant="subtitle" accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      {caption ? <Muted small>{caption}</Muted> : null}
      {children}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  return <View style={[s.divider, style]} />;
}

/** Cifra con su etiqueta. */
export function Figure({
  value,
  label,
  tone = 'ink',
  style,
}: {
  value: string;
  label: string;
  tone?: ColorToken;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles();
  return (
    <View style={[s.figure, style]}>
      <AppText variant="figure" tone={tone}>
        {value}
      </AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

/** Fila de cifras separadas por líneas finas. */
export function FigureRow({
  children,
  flush,
}: {
  children: React.ReactNode;
  /** Sin línea superior, para usar bajo el título de una sección. */
  flush?: boolean;
}) {
  const s = useStyles();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[s.figureRow, flush ? s.figureRowFlush : null]}>
      {items.map((child, index) => (
        <View key={index} style={[s.figureCell, index > 0 ? s.figureCellRule : null]}>
          {child}
        </View>
      ))}
    </View>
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
  const s = useStyles();
  return (
    <View style={[s.grow, s.figure]}>
      <AppText variant="figure">{value}</AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      {hint ? <Muted small>{hint}</Muted> : null}
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const s = useStyles();
  const width = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <View
      style={s.track}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(width) }}>
      <View style={[s.fill, { width: `${width}%` }]} />
    </View>
  );
}

export function ProgressRing({
  value,
  children,
  size = 236,
}: {
  value: number;
  children: React.ReactNode;
  size?: number;
}) {
  return (
    <Dial value={value} size={size}>
      {children}
    </Dial>
  );
}

type ButtonVariant = 'primary' | 'soft' | 'ghost' | 'warn' | 'danger';

export function PrimaryButton({
  label,
  variant = 'primary',
  disabled,
  icon,
  style,
  ...props
}: Omit<PressableProps, 'style'> & {
  label: string;
  variant?: ButtonVariant;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const s = useStyles();
  const tones: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.button, fg: c.buttonInk },
    soft: { bg: c.sunken, fg: c.ink },
    ghost: { bg: 'transparent', fg: c.ink, border: c.line },
    warn: { bg: c.accentSoft, fg: c.ink },
    danger: { bg: c.dangerSoft, fg: c.danger },
  };
  const tone = tones[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      {...props}
      disabled={disabled}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: tone.bg },
        tone.border ? [s.chipBorder, { borderColor: tone.border }] : null,
        pressed ? s.pressed : null,
        disabled ? s.disabled : null,
        style,
      ]}>
      {icon ? <Icon name={icon} size={18} color={tone.fg} strokeWidth={2} /> : null}
      <Text style={[type.button, { color: tone.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function GhostButton({
  label,
  ...props
}: Omit<PressableProps, 'style'> & { label: string; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  return <PrimaryButton {...props} label={label} variant="ghost" />;
}

/** Enlace de texto para acciones secundarias. */
export function TextButton({
  label,
  tone = 'ink',
  ...props
}: Omit<PressableProps, 'style'> & { label: string; tone?: ColorToken }) {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      {...props}
      style={({ pressed }) => [s.textButton, pressed ? s.pressed : null]}>
      <AppText variant="bodyStrong" tone={tone} style={s.textButtonLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  ...props
}: Omit<PressableProps, 'style'> & { icon: IconName; label: string }) {
  const { c } = useTheme();
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      {...props}
      style={({ pressed }) => [s.iconButton, pressed ? s.pressed : null, props.disabled ? s.disabled : null]}>
      <Icon name={icon} size={22} color={c.ink} strokeWidth={2} />
    </Pressable>
  );
}

/** Estado corto. accent = disponible/activo; warn = requiere atención; muted = neutro. */
export function Chip({
  label,
  tone = 'muted',
}: {
  label: string;
  tone?: 'muted' | 'accent' | 'warn';
}) {
  const { c } = useTheme();
  const s = useStyles();
  const palette = {
    muted: { bg: c.sunken, fg: c.muted, dot: null as string | null, border: undefined as string | undefined },
    accent: { bg: c.accentSoft, fg: c.ink, dot: c.accent, border: undefined },
    warn: { bg: 'transparent', fg: c.ink, dot: c.ink, border: c.line },
  }[tone];
  return (
    <View
      style={[
        s.chip,
        { backgroundColor: palette.bg },
        palette.border ? [s.chipBorder, { borderColor: palette.border }] : null,
      ]}>
      {palette.dot ? <View style={[s.chipDot, { backgroundColor: palette.dot }]} /> : null}
      <Text style={[type.caption, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  trailing,
  leading,
  onPress,
}: {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  leading?: React.ReactNode;
  onPress?: () => void;
}) {
  const s = useStyles();
  const content = (
    <>
      {leading}
      <View style={s.grow}>
        <AppText variant="subtitle">{title}</AppText>
        {subtitle ? (
          <Muted small style={s.rowSub}>
            {subtitle}
          </Muted>
        ) : null}
      </View>
      {trailing}
    </>
  );
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [s.listRow, pressed ? s.pressed : null]}>
        {content}
      </Pressable>
    );
  }
  return <View style={s.listRow}>{content}</View>;
}

export function SwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
  disabled,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { c } = useTheme();
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      trailing={
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={onValueChange}
          accessibilityLabel={title}
          trackColor={{ true: c.ink, false: c.tick }}
          thumbColor={value ? c.bg : c.muted}
          ios_backgroundColor={c.tick}
        />
      }
    />
  );
}

export function Field({
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  const s = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={c.muted}
      selectionColor={c.accent}
      cursorColor={c.ink}
      {...props}
      onFocus={event => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={event => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[s.field, focused ? s.fieldFocused : null, style]}
    />
  );
}

/** Hoja inferior modal. Base de todos los diálogos de la app. */
export function Sheet({
  visible,
  onClose,
  children,
  closeLabel,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  closeLabel?: string;
}) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const screenHeight = Dimensions.get('screen').height;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      {/* En Android el contenedor del Modal puede medir menos que su ventana; se fija al alto de pantalla. */}
      <View style={[s.modalRoot, { height: screenHeight }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}>
          <View style={s.modalBackdrop} />
        </Pressable>
        <View
          style={[s.sheet, { paddingBottom: spacing.lg + insets.bottom }]}
          accessibilityViewIsModal>
          <View style={s.grabber} />
          {children}
        </View>
      </View>
    </Modal>
  );
}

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
  /** Cifra grande que resume el diálogo, por ejemplo los minutos disponibles. */
  markLabel?: string;
  title: string;
  body: string;
  actionLabel: string;
  closeLabel?: string;
}) {
  const s = useStyles();
  return (
    <Sheet visible={visible} onClose={onClose} closeLabel={closeLabel ?? actionLabel}>
      <View style={s.sheetBody}>
        {eyebrow || chip ? (
          <View style={s.sheetMeta}>
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            {chip ? <Chip label={chip} tone={chipTone} /> : null}
          </View>
        ) : null}
        {markLabel ? (
          <AppText variant="hero" style={s.sheetMark}>
            {markLabel}
          </AppText>
        ) : null}
        <Title>{title}</Title>
        <Muted>{body}</Muted>
      </View>
      <View style={s.sheetActions}>
        <PrimaryButton
          label={actionLabel}
          onPress={() => {
            // Cerrar primero: la acción suele abrir otra ventana (ajustes o un permiso del sistema).
            onClose();
            if (onAction) {
              setTimeout(onAction, 150);
            }
          }}
        />
        {closeLabel ? <GhostButton label={closeLabel} onPress={onClose} /> : null}
      </View>
    </Sheet>
  );
}

const useStyles = makeStyles(c => ({
  screen: {
    flex: 1,
    backgroundColor: c.bg,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  cardPad: {
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  sectionRule: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.line,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.line,
  },
  figureRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: c.line,
  },
  figureRowFlush: {
    borderTopWidth: 0,
  },
  figureCell: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
  },
  figureCellRule: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: c.line,
    paddingLeft: spacing.md,
  },
  track: {
    height: 4,
    backgroundColor: c.tick,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    backgroundColor: c.ink,
    borderRadius: radius.full,
  },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  textButton: {
    paddingVertical: spacing.xs,
    alignSelf: 'flex-start',
  },
  textButtonLabel: {
    textDecorationLine: 'underline',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  chipBorder: {
    borderWidth: 1,
  },
  figure: {
    gap: 2,
  },
  chipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    minHeight: 48,
  },
  rowSub: {
    marginTop: 2,
  },
  grow: {
    flex: 1,
  },
  field: {
    ...type.body,
    fontSize: 16,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: c.ink,
  },
  fieldFocused: {
    borderColor: c.ink,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.985 }],
  },
  disabled: {
    opacity: 0.4,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: c.scrim,
  },
  sheet: {
    backgroundColor: c.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.lg,
    maxHeight: '92%',
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.tick,
  },
  sheetBody: {
    gap: spacing.sm,
  },
  sheetMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sheetMark: {
    marginTop: spacing.xs,
  },
  sheetActions: {
    gap: spacing.sm,
  },
}));
