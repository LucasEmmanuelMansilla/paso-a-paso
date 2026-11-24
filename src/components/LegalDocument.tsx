import React from 'react';
import { ScrollView, View } from 'react-native';
import { AppText, Muted, Screen } from './ui';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

/** Texto largo para leer: una columna, sin cajas, títulos con jerarquía clara. */
export function LegalDocument({
  scope,
  sections,
}: {
  scope: 'privacy' | 'terms';
  sections: string[];
}) {
  const styles = useStyles();
  return (
    <Screen safeTop={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Muted small>{t(`${scope}.updated`)}</Muted>
          <AppText variant="body" style={styles.lead}>
            {t(`${scope}.intro`)}
          </AppText>
        </View>
        {sections.map(key => (
          <View key={key} style={styles.section}>
            <AppText variant="subtitle" accessibilityRole="header">
              {t(`${scope}.${key}Title`)}
            </AppText>
            <AppText variant="body" style={styles.body}>
              {t(`${scope}.${key}`)}
            </AppText>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  head: {
    gap: spacing.sm,
  },
  lead: {
    fontSize: 17,
    lineHeight: 26,
  },
  section: {
    gap: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  body: {
    color: c.ink,
    opacity: 0.86,
  },
}));
