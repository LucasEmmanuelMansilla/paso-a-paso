import { es, type Messages } from './locales/es';

export type Locale = 'es';
export type MessageKey = string;

const catalogs: Record<Locale, Messages> = { es };

let locale: Locale = 'es';

type Primitive = string | number | boolean;

function readPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, part) => {
    if (node == null || typeof node !== 'object') {
      return undefined;
    }
    return (node as Record<string, unknown>)[part];
  }, source);
}

export function interpolate(
  template: string,
  vars?: Record<string, Primitive>,
): string {
  if (!vars) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] == null ? `{${name}}` : String(vars[name]),
  );
}

export function t(key: string, vars?: Record<string, Primitive>): string {
  const value = readPath(catalogs[locale], key);
  if (typeof value !== 'string') {
    return interpolate(key, vars);
  }
  return interpolate(value, vars);
}

export function weekdayLabel(weekday: number): string {
  const labels = catalogs[locale].weekdays;
  return labels[weekday] ?? String(weekday);
}

export function setLocale(next: Locale): void {
  locale = next;
}

export function getLocale(): Locale {
  return locale;
}

export function useT() {
  return { t, locale, weekdayLabel };
}

export { es };
export type { Messages };
