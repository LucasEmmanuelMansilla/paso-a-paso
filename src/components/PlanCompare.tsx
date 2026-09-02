import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { t } from '../i18n';
import { colors, spacing, type } from '../theme';

const ROWS = [
  ['plus.compareApps', 'plus.compareAppsFree', 'plus.compareAppsPlus'],
  ['plus.compareSchedule', 'plus.compareScheduleFree', 'plus.compareSchedulePlus'],
  ['plus.compareUnlock', 'plus.compareUnlockFree', 'plus.compareUnlockPlus'],
  ['plus.compareHistory', 'plus.compareHistoryFree', 'plus.compareHistoryPlus'],
] as const;

export function PlanCompare() {
  return (
    <View>
      <View style={[styles.row, styles.header]}>
        <Text style={[styles.cell, styles.label]} />
        <Text style={[styles.cell, styles.value, styles.headerText]}>{t('plus.compareFree')}</Text>
        <Text style={[styles.cell, styles.value, styles.headerText, styles.plus]}>
          {t('plus.comparePlus')}
        </Text>
      </View>
      {ROWS.map(([label, free, plus], index) => (
        <View key={label} style={[styles.row, index === ROWS.length - 1 ? styles.last : null]}>
          <Text style={[styles.cell, styles.label]}>{t(label)}</Text>
          <Text style={[styles.cell, styles.value]}>{t(free)}</Text>
          <Text style={[styles.cell, styles.value, styles.plus]}>{t(plus)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  header: {
    paddingTop: 0,
  },
  last: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  cell: {
    ...type.body,
    fontSize: 13,
    lineHeight: 18,
  },
  label: {
    flex: 1.35,
    color: colors.muted,
  },
  value: {
    flex: 1,
    color: colors.ink,
    fontWeight: '600',
  },
  headerText: {
    ...type.caption,
    color: colors.muted,
    fontWeight: '700',
  },
  plus: {
    color: colors.accent,
  },
});
