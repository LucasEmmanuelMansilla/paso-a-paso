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
import { t } from '../i18n';
import { makeStyles, radius, spacing, type, useTheme, type Palette } from '../theme';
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

/** Cifra con su etiqueta. */
export function Figure({ value, label }: { value: string; label: string }) {
  const s = useStyles();
  return (
    <View style={s.figure}>
      <AppText variant="figure">{value}</AppText>
      <Muted small>{label}</Muted>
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

type ButtonVariant = 'primary' | 'ghost';

export function PrimaryButton({
  label,
  variant = 'primary',
  size = 'md',
  disabled,
  style,
  ...props
}: Omit<PressableProps, 'style'> & {
  label: string;
  variant?: ButtonVariant;
  /** `sm` es para botones dentro de una fila. */
  size?: 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const s = useStyles();
  const ghost = variant === 'ghost';
  const small = size === 'sm';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={small ? 6 : undefined}
      {...props}
      disabled={disabled}
      style={({ pressed }) => [
        s.button,
        small ? s.buttonSm : null,
        ghost ? s.buttonGhost : s.buttonPrimary,
        pressed ? s.pressed : null,
        disabled ? s.disabled : null,
        style,
      ]}>
      <Text style={[small ? type.bodyStrong : type.button, { color: ghost ? c.ink : c.buttonInk }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function GhostButton({
  label,
  ...props
}: Omit<PressableProps, 'style'> & { label: string; style?: StyleProp<ViewStyle> }) {
  return <PrimaryButton {...props} label={label} variant="ghost" />;
}

/** Enlace de texto para acciones secundarias. */
export function TextButton({
  label,
  tone = 'ink',
  center,
  ...props
}: Omit<PressableProps, 'style'> & { label: string; tone?: ColorToken; center?: boolean }) {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      {...props}
      style={({ pressed }) => [
        s.textButton,
        center ? s.textButtonCenter : null,
        pressed ? s.pressed : null,
      ]}>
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

/** Lista de filas separadas por líneas finas, con un título opcional. */
export function RowGroup({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const s = useStyles();
  return (
    <View>
      {title ? (
        <AppText variant="small" tone="muted" accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      {React.Children.toArray(children).map((child, index) => (
        <View key={index} style={index > 0 ? s.rowRule : null}>
          {child}
        </View>
      ))}
    </View>
  );
}

/** Una fila: título, como mucho una línea de detalle y un dato o control a la derecha. */
export function ListRow({
  title,
  subtitle,
  value,
  leading,
  trailing,
  chevron,
  tone = 'ink',
  onPress,
}: {
  title: string;
  subtitle?: string;
  /** Dato corto a la derecha. */
  value?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Indica que la fila abre otra pantalla. */
  chevron?: boolean;
  tone?: ColorToken;
  onPress?: () => void;
}) {
  const { c } = useTheme();
  const s = useStyles();
  const content = (
    <>
      {leading}
      <View style={s.grow}>
        <AppText variant="subtitle" tone={tone}>
          {title}
        </AppText>
        {subtitle ? <Muted small>{subtitle}</Muted> : null}
      </View>
      {value ? <Muted>{value}</Muted> : null}
      {trailing}
      {chevron ? <Icon name="chevron" size={20} color={c.muted} /> : null}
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

export function Toggle({
  value,
  onValueChange,
  label,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  label: string;
}) {
  const { c } = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      accessibilityLabel={label}
      trackColor={{ true: c.ink, false: c.tick }}
      thumbColor={value ? c.bg : c.muted}
      ios_backgroundColor={c.tick}
    />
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
      trailing={<Toggle value={value} onValueChange={onValueChange} label={title} />}
    />
  );
}

/** Fila con dos zonas: a la izquierda se abre el detalle, a la derecha se activa. */
export function SplitSwitchRow({
  title,
  subtitle,
  leading,
  value,
  onValueChange,
  switchLabel,
  onPress,
}: {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  value: boolean;
  onValueChange: (value: boolean) => void;
  switchLabel: string;
  onPress: () => void;
}) {
  const s = useStyles();
  return (
    <View style={s.splitRow}>
      <View style={s.grow}>
        <ListRow title={title} subtitle={subtitle} leading={leading} onPress={onPress} />
      </View>
      <View style={s.splitRule} />
      <Toggle value={value} onValueChange={onValueChange} label={switchLabel} />
    </View>
  );
}

/** Marca discreta de una función de Paso Plus. */
export function PlusTag() {
  const s = useStyles();
  return (
    <View style={s.plusTag}>
      <AppText variant="caption" tone="muted">
        {t('plus.tag')}
      </AppText>
    </View>
  );
}

/** Dos o más vistas de una misma pantalla. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  const s = useStyles();
  return (
    <View style={s.segmented} accessibilityRole="tablist">
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              s.segment,
              selected ? s.segmentOn : null,
              pressed ? s.pressed : null,
            ]}>
            <AppText variant="bodyStrong" tone={selected ? 'ink' : 'muted'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Acción fija al pie de una pantalla. */
export function Footer({ children }: { children: React.ReactNode }) {
  const s = useStyles();
  return <View style={s.footer}>{children}</View>;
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

/** Título y frase de una hoja. */
export function SheetHead({ title, body }: { title: string; body?: string }) {
  const s = useStyles();
  return (
    <View style={s.sheetHead}>
      <Title>{title}</Title>
      {body ? <Muted>{body}</Muted> : null}
    </View>
  );
}

/** Diálogo corto: un título, una frase y hasta dos botones. */
export function AppModal({
  visible,
  onClose,
  onAction,
  title,
  body,
  actionLabel,
  closeLabel,
}: {
  visible: boolean;
  onClose: () => void;
  onAction?: () => void;
  title: string;
  body: string;
  actionLabel: string;
  closeLabel?: string;
}) {
  const s = useStyles();
  return (
    <Sheet visible={visible} onClose={onClose} closeLabel={closeLabel ?? actionLabel}>
      <SheetHead title={title} body={body} />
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
  figure: {
    gap: 2,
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
  },
  buttonSm: {
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.sm,
  },
  buttonPrimary: {
    backgroundColor: c.button,
  },
  buttonGhost: {
    borderWidth: 1,
    borderColor: c.line,
  },
  textButton: {
    paddingVertical: spacing.xs,
    alignSelf: 'flex-start',
  },
  textButtonCenter: {
    alignSelf: 'center',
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
  rowRule: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.line,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    minHeight: 60,
    paddingVertical: spacing.sm,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  splitRule: {
    width: 1,
    height: 28,
    backgroundColor: c.line,
  },
  plusTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.line,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    backgroundColor: c.sunken,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  segmentOn: {
    backgroundColor: c.surface,
  },
  footer: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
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
  sheetHead: {
    gap: spacing.xs,
  },
  sheetActions: {
    gap: spacing.sm,
  },
}));
