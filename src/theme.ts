import { useMemo } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

/**
 * Esfera: la app como un instrumento de precisión.
 * Neutros de grafito y piedra; el único color es la aguja ámbar.
 * Los números se leen en Archivo condensada, como en la esfera de un cronógrafo.
 */

export type Palette = {
  /** Fondo de pantalla. */
  bg: string;
  /** Superficie elevada (hojas, campos, el canje del bloqueo). */
  surface: string;
  /** Superficie hundida, para controles dentro de una superficie. */
  sunken: string;
  ink: string;
  muted: string;
  line: string;
  /** Marcas del dial que todavía no se recorrieron. */
  tick: string;
  /** La aguja: único color de marca. Para trazos y puntos, no para texto. */
  accent: string;
  /** Ámbar con contraste suficiente para usarse como texto. */
  accentText: string;
  /** Fondo suave para estados que usan el acento. */
  accentSoft: string;
  /** Botón principal: tinta sobre piedra. */
  button: string;
  buttonInk: string;
  danger: string;
  dangerSoft: string;
  scrim: string;
  /** Barra de pestañas. */
  bar: string;
};

const light: Palette = {
  bg: '#ECEDEA',
  surface: '#F8F8F6',
  sunken: '#E2E3DF',
  ink: '#1A1C1E',
  muted: '#62666A',
  line: '#D3D5D1',
  tick: '#C6C8C4',
  accent: '#DE9B00',
  accentText: '#865B00',
  accentSoft: '#F4E6C2',
  button: '#1A1C1E',
  buttonInk: '#F8F8F6',
  danger: '#B3261E',
  dangerSoft: '#F3DCD9',
  scrim: 'rgba(26, 28, 30, 0.48)',
  bar: '#F3F3F1',
};

const dark: Palette = {
  bg: '#17191B',
  surface: '#212427',
  sunken: '#1C1F21',
  ink: '#ECEDEA',
  muted: '#9A9EA1',
  line: '#303437',
  tick: '#383C3F',
  accent: '#F2B321',
  accentText: '#F2B321',
  accentSoft: '#3A2F14',
  button: '#ECEDEA',
  buttonInk: '#17191B',
  danger: '#FF8A80',
  dangerSoft: '#3D2422',
  scrim: 'rgba(0, 0, 0, 0.62)',
  bar: '#1B1D20',
};

export const palettes = { light, dark } as const;

/** Familias estáticas en assets/fonts. El nombre ya incluye el peso: no usar fontWeight con ellas. */
export const fonts = {
  regular: 'Archivo-Regular',
  medium: 'Archivo-Medium',
  semibold: 'Archivo-SemiBold',
  bold: 'Archivo-Bold',
  /** Títulos. */
  condensed: 'ArchivoCondensed-SemiBold',
  /** Cifras grandes. */
  figure: 'ArchivoExtraCondensed-SemiBold',
} as const;

export const spacing = {
  xxs: 4,
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Radios por jerarquía: controles pequeños, botones, hojas. */
export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 999,
} as const;

export const type = {
  /** Cifra protagonista (pasos en el dial). */
  hero: {
    fontFamily: fonts.figure,
    fontSize: 64,
    lineHeight: 64,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums' as const],
  },
  /** Cifras secundarias (minutos, saldos). */
  figure: {
    fontFamily: fonts.figure,
    fontSize: 32,
    lineHeight: 34,
    fontVariant: ['tabular-nums' as const],
  },
  display: {
    fontFamily: fonts.condensed,
    fontSize: 34,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  title: {
    fontFamily: fonts.condensed,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyStrong: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  button: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
  },
} as const;

export type Theme = {
  c: Palette;
  dark: boolean;
};

export function useTheme(): Theme {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return useMemo(() => ({ c: isDark ? dark : light, dark: isDark }), [isDark]);
}

/**
 * Estilos que dependen de la paleta. Se calculan una vez por modo.
 *   const useStyles = makeStyles(c => ({ root: { backgroundColor: c.bg } }));
 */
type StylesInput = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<S extends StylesInput>(
  factory: (c: Palette, dark: boolean) => S & StylesInput,
) {
  const cache: { light?: Readonly<S>; dark?: Readonly<S> } = {};
  return function useStyles(): Readonly<S> {
    const { dark: isDark } = useTheme();
    const key = isDark ? 'dark' : 'light';
    if (!cache[key]) {
      cache[key] = StyleSheet.create<S>(factory(isDark ? dark : light, isDark));
    }
    return cache[key] as Readonly<S>;
  };
}
