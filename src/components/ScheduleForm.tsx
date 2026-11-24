import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { TimeField } from './TimeField';
import { Card, Icon, Muted, Section, SwitchRow } from './ui';
import type { DaySchedule, ScheduleConfig } from '../domain/models';
import { isValidDayWindowRange } from '../domain/schedule';
import { applySharedScheduleWindow, sharedScheduleWindow } from '../domain/featureGates';
import { t, weekdayLabel } from '../i18n';
import { makeStyles, radius, spacing, type, useTheme } from '../theme';

/** La semana empieza el lunes. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function sortDays(days: DaySchedule[]) {
  return days
    .slice()
    .sort((a, b) => WEEK_ORDER.indexOf(a.weekday) - WEEK_ORDER.indexOf(b.weekday));
}

export function ScheduleForm({
  schedule,
  onChange,
  plus,
  showPlanLimits = true,
  onRequestUpgrade,
}: {
  schedule: ScheduleConfig;
  onChange: (next: ScheduleConfig) => void;
  plus: boolean;
  showPlanLimits?: boolean;
  onRequestUpgrade?: () => void;
}) {
  const days = sortDays(schedule.days);

  if (!plus) {
    return (
      <FreeScheduleForm
        schedule={schedule}
        days={days}
        onChange={onChange}
        showPlanLimits={showPlanLimits}
        onRequestUpgrade={onRequestUpgrade}
      />
    );
  }

  return (
    <>
      <Muted small>{t('schedule.autoHint')}</Muted>
      {days.map(day => (
        <DayScheduleCard key={day.weekday} day={day} schedule={schedule} onChange={onChange} />
      ))}
    </>
  );
}

function WeekdayPicker({
  days,
  onToggle,
}: {
  days: DaySchedule[];
  onToggle: (weekday: number, enabled: boolean) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.week}>
      {days.map(day => {
        const label = weekdayLabel(day.weekday);
        return (
          <Pressable
            key={day.weekday}
            accessibilityRole="checkbox"
            accessibilityLabel={label}
            accessibilityState={{ checked: day.enabled }}
            onPress={() => onToggle(day.weekday, !day.enabled)}
            style={({ pressed }) => [
              styles.day,
              day.enabled ? styles.dayOn : null,
              pressed ? styles.pressed : null,
            ]}>
            <Text style={[styles.dayLabel, day.enabled ? styles.dayLabelOn : null]}>
              {label.slice(0, 2)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function FreeScheduleForm({
  schedule,
  days,
  onChange,
  showPlanLimits,
  onRequestUpgrade,
}: {
  schedule: ScheduleConfig;
  days: DaySchedule[];
  onChange: (next: ScheduleConfig) => void;
  showPlanLimits: boolean;
  onRequestUpgrade?: () => void;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  const window = sharedScheduleWindow(schedule);
  const enabledCount = days.filter(day => day.enabled).length;

  const setDays = (nextDays: DaySchedule[]) => {
    const next = {
      ...schedule,
      days: nextDays,
      enabled: nextDays.some(item => item.enabled),
    };
    onChange(applySharedScheduleWindow(next, window.startMinutes, window.endMinutes));
  };

  const updateWindow = (startMinutes: number, endMinutes: number | null) => {
    onChange({
      ...applySharedScheduleWindow(schedule, startMinutes, endMinutes),
      enabled: schedule.days.some(item => item.enabled),
    });
  };

  return (
    <>
      <Section first title={t('schedule.daysTitle')} caption={t('schedule.daysCount', { count: enabledCount })}>
        <WeekdayPicker
          days={days}
          onToggle={(weekday, enabled) =>
            setDays(
              schedule.days.map(item => (item.weekday === weekday ? { ...item, enabled } : item)),
            )
          }
        />
      </Section>
      <Section title={t('schedule.sharedWindow')} caption={t('schedule.sharedWindowHint')}>
        <View style={styles.times}>
          <TimeField
            label={t('schedule.start')}
            minutes={window.startMinutes}
            invalidMessage={t('schedule.invalidRange')}
            isAllowed={startMinutes => isValidDayWindowRange(startMinutes, window.endMinutes)}
            onCommit={startMinutes => {
              if (startMinutes == null || !isValidDayWindowRange(startMinutes, window.endMinutes)) {
                return;
              }
              updateWindow(startMinutes, window.endMinutes);
            }}
          />
          <TimeField
            label={t('schedule.end')}
            minutes={window.endMinutes}
            allowEmpty
            placeholder={t('schedule.endPlaceholder')}
            invalidMessage={t('schedule.invalidRange')}
            isAllowed={endMinutes => isValidDayWindowRange(window.startMinutes, endMinutes)}
            onCommit={endMinutes => {
              if (endMinutes != null && !isValidDayWindowRange(window.startMinutes, endMinutes)) {
                return;
              }
              updateWindow(window.startMinutes, endMinutes);
            }}
          />
        </View>
        <Muted small>{t('schedule.endHint')}</Muted>
      </Section>
      <Muted small>{t('schedule.autoHint')}</Muted>
      {showPlanLimits ? (
        <Pressable
          onPress={onRequestUpgrade}
          disabled={!onRequestUpgrade}
          accessibilityRole={onRequestUpgrade ? 'button' : undefined}
          accessibilityLabel={t('plus.upgradeTitle')}
          style={styles.plusNote}>
          <Icon name="star" size={16} color={c.muted} />
          <Muted small style={styles.grow}>
            {t('plus.scheduleShared')}
          </Muted>
        </Pressable>
      ) : null}
    </>
  );
}

function DayScheduleCard({
  day,
  schedule,
  onChange,
}: {
  day: DaySchedule;
  schedule: ScheduleConfig;
  onChange: (next: ScheduleConfig) => void;
}) {
  const styles = useStyles();
  const updateDay = (patch: Partial<DaySchedule>) => {
    const days = schedule.days.map(item =>
      item.weekday === day.weekday ? { ...item, ...patch } : item,
    );
    onChange({
      ...schedule,
      days,
      enabled: days.some(item => item.enabled),
    });
  };

  return (
    <Card style={styles.dayCard}>
      <SwitchRow
        title={weekdayLabel(day.weekday)}
        value={day.enabled}
        onValueChange={enabled => updateDay({ enabled })}
      />
      {day.enabled ? (
        <View style={styles.times}>
          <TimeField
            label={t('schedule.start')}
            minutes={day.startMinutes}
            invalidMessage={t('schedule.invalidRange')}
            isAllowed={startMinutes => isValidDayWindowRange(startMinutes, day.endMinutes)}
            onCommit={startMinutes => {
              if (startMinutes == null || !isValidDayWindowRange(startMinutes, day.endMinutes)) {
                return;
              }
              updateDay({ startMinutes, endMinutes: day.endMinutes });
            }}
          />
          <TimeField
            label={t('schedule.end')}
            minutes={day.endMinutes}
            allowEmpty
            placeholder={t('schedule.endPlaceholder')}
            invalidMessage={t('schedule.invalidRange')}
            isAllowed={endMinutes => isValidDayWindowRange(day.startMinutes, endMinutes)}
            onCommit={endMinutes => {
              if (endMinutes != null && !isValidDayWindowRange(day.startMinutes, endMinutes)) {
                return;
              }
              updateDay({ startMinutes: day.startMinutes, endMinutes });
            }}
          />
        </View>
      ) : null}
    </Card>
  );
}

const useStyles = makeStyles(c => ({
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  day: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 48,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOn: {
    backgroundColor: c.ink,
    borderColor: c.ink,
  },
  dayLabel: {
    ...type.bodyStrong,
    color: c.muted,
  },
  dayLabelOn: {
    color: c.bg,
  },
  pressed: {
    opacity: 0.8,
  },
  times: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  plusNote: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  grow: {
    flex: 1,
  },
  dayCard: {
    gap: spacing.sm,
  },
}));

