import React from 'react';
import { Text, View } from 'react-native';
import { t } from '../i18n';
import { makeStyles, spacing, type } from '../theme';

const ROWS = [
  ['plus.compareApps', 'plus.compareAppsFree', 'plus.compareAppsPlus'],
  ['plus.compareSchedule', 'plus.compareScheduleFree', 'plus.compareSchedulePlus'],
  ['plus.compareUnlock', 'plus.compareUnlockFree', 'plus.compareUnlockPlus'],
  ['plus.compareHistory', 'plus.compareHistoryFree', 'plus.compareHistoryPlus'],
] as const;

export function PlanCompare() {
  const styles = useStyles();
  return (
    <View>
      <View style={[styles.row, styles.header]}>
        <Text style={[styles.cell, styles.label]} />
        <Text style={[styles.cell, styles.value, styles.headerText]}>{t('plus.compareFree')}</Text>
        <Text style={[styles.cell, styles.value, styles.headerText, styles.headerPlus]}>
          {t('plus.comparePlus')}
        </Text>
      </View>
      {ROWS.map(([label, free, plus]) => (
        <View key={label} style={styles.row} accessible accessibilityLabel={`${t(label)}: ${t('plus.compareFree')} ${t(free)}, ${t('plus.comparePlus')} ${t(plus)}`}>
          <Text style={[styles.cell, styles.label]}>{t(label)}</Text>
          <Text style={[styles.cell, styles.value, styles.free]}>{t(free)}</Text>
          <Text style={[styles.cell, styles.value]}>{t(plus)}</Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(c => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  header: {
    borderTopWidth: 0,
    paddingTop: 0,
  },
  cell: {
    ...type.small,
  },
  label: {
    flex: 1.3,
    color: c.muted,
  },
  value: {
    flex: 1,
    fontFamily: type.bodyStrong.fontFamily,
    color: c.ink,
  },
  free: {
    color: c.muted,
  },
  headerText: {
    ...type.caption,
    color: c.muted,
  },
  headerPlus: {
    color: c.ink,
  },
}));
