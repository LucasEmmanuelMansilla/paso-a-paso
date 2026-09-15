import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Muted } from '../../components/ui';
import type { PasswordIssue } from '../../domain/passwordPolicy';
import { t } from '../../i18n';
import { colors, type } from '../../theme';

const RULES: PasswordIssue[] = ['minLength', 'letter', 'number', 'common'];

export function PasswordRules({
  password,
  issues,
}: {
  password: string;
  issues: PasswordIssue[];
}) {
  return (
    <View style={styles.rules}>
      <Muted style={styles.rulesTitle}>{t('auth.rulesTitle')}</Muted>
      {RULES.map(rule => (
        <RuleRow
          key={rule}
          label={t(`auth.issues.${rule}`)}
          ok={Boolean(password) && !issues.includes(rule)}
        />
      ))}
    </View>
  );
}

function RuleRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View style={styles.ruleRow}>
      <View style={[styles.ruleDot, ok ? styles.ruleDotOk : null]} />
      <Text style={[styles.ruleText, ok ? styles.ruleTextOk : null]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rules: {
    gap: 8,
  },
  rulesTitle: {
    fontSize: 13,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.line,
  },
  ruleDotOk: {
    backgroundColor: colors.accent,
  },
  ruleText: {
    ...type.body,
    color: colors.muted,
    fontSize: 13,
    flex: 1,
  },
  ruleTextOk: {
    color: colors.ink,
  },
});
