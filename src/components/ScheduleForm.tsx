import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { TimeField } from './TimeField';
import { AppText, ListRow, PlusTag, RowGroup, SplitSwitchRow } from './ui';
import type { DaySchedule, ScheduleConfig } from '../domain/models';
import { isValidDayWindowRange } from '../domain/schedule';
import { applySharedScheduleWindow, sharedScheduleWindow } from '../domain/featureGates';
import { t, weekdayLabel } from '../i18n';
import { hoursSummary, sortWeek } from './scheduleSummary';
import { makeStyles, radius, spacing, type } from '../theme';

export function ScheduleForm({
  schedule,
  onChange,
  plus,
  onRequestUpgrade,
}: {
  schedule: ScheduleConfig;
  onChange: (next: ScheduleConfig) => void;
  plus: boolean;
  /** Si se indica, en el plan gratis se ofrece el horario distinto por día. */
  onRequestUpgrade?: () => void;
}) {
  const days = sortWeek(schedule.days);

  if (!plus) {
    return (
      <SharedScheduleForm
        schedule={schedule}
        days={days}
        onChange={onChange}
        onRequestUpgrade={onRequestUpgrade}
      />
    );
  }

  return <DailyScheduleForm schedule={schedule} days={days} onChange={onChange} />;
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

/** Desde y hasta. «Hasta» vacío llega al final del día. */
function HoursFields({
  startMinutes,
  endMinutes,
  onChange,
}: {
  startMinutes: number;
  endMinutes: number | null;
  onChange: (startMinutes: number, endMinutes: number | null) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.times}>
      <TimeField
        label={t('schedule.start')}
        minutes={startMinutes}
        invalidMessage={t('schedule.invalidRange')}
        isAllowed={value => isValidDayWindowRange(value, endMinutes)}
        onCommit={value => {
          if (value == null || !isValidDayWindowRange(value, endMinutes)) {
            return;
          }
          onChange(value, endMinutes);
        }}
      />
      <TimeField
        label={t('schedule.end')}
        minutes={endMinutes}
        allowEmpty
        placeholder={t('schedule.endPlaceholder')}
        invalidMessage={t('schedule.invalidRange')}
        isAllowed={value => isValidDayWindowRange(startMinutes, value)}
        onCommit={value => {
          if (value != null && !isValidDayWindowRange(startMinutes, value)) {
            return;
          }
          onChange(startMinutes, value);
        }}
      />
    </View>
  );
}

function SharedScheduleForm({
  schedule,
  days,
  onChange,
  onRequestUpgrade,
}: {
  schedule: ScheduleConfig;
  days: DaySchedule[];
  onChange: (next: ScheduleConfig) => void;
  onRequestUpgrade?: () => void;
}) {
  const styles = useStyles();
  const window = sharedScheduleWindow(schedule);

  const setDays = (nextDays: DaySchedule[]) => {
    const next = {
      ...schedule,
      days: nextDays,
      enabled: nextDays.some(item => item.enabled),
    };
    onChange(applySharedScheduleWindow(next, window.startMinutes, window.endMinutes));
  };

  return (
    <>
      <View style={styles.block}>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('schedule.days')}
        </AppText>
        <WeekdayPicker
          days={days}
          onToggle={(weekday, enabled) =>
            setDays(
              schedule.days.map(item => (item.weekday === weekday ? { ...item, enabled } : item)),
            )
          }
        />
      </View>
      <View style={styles.block}>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('schedule.hours')}
        </AppText>
        <HoursFields
          startMinutes={window.startMinutes}
          endMinutes={window.endMinutes}
          onChange={(startMinutes, endMinutes) =>
            onChange({
              ...applySharedScheduleWindow(schedule, startMinutes, endMinutes),
              enabled: schedule.days.some(item => item.enabled),
            })
          }
        />
      </View>
      {onRequestUpgrade ? (
        <ListRow
          title={t('schedule.differentHours')}
          trailing={<PlusTag />}
          onPress={onRequestUpgrade}
        />
      ) : null}
    </>
  );
}

/** Un día por fila. Solo se ven las horas del día que se toca. */
function DailyScheduleForm({
  schedule,
  days,
  onChange,
}: {
  schedule: ScheduleConfig;
  days: DaySchedule[];
  onChange: (next: ScheduleConfig) => void;
}) {
  const styles = useStyles();
  const [openDay, setOpenDay] = useState<number | null>(null);

  const updateDay = (weekday: number, patch: Partial<DaySchedule>) => {
    const nextDays = schedule.days.map(item =>
      item.weekday === weekday ? { ...item, ...patch } : item,
    );
    onChange({
      ...schedule,
      days: nextDays,
      enabled: nextDays.some(item => item.enabled),
    });
  };

  return (
    <RowGroup>
      {days.map(day => {
        const label = weekdayLabel(day.weekday);
        return (
          <View key={day.weekday}>
            <SplitSwitchRow
              title={label}
              subtitle={
                day.enabled
                  ? hoursSummary(day.startMinutes, day.endMinutes)
                  : t('schedule.off')
              }
              value={day.enabled}
              switchLabel={label}
              onValueChange={enabled => updateDay(day.weekday, { enabled })}
              onPress={() =>
                setOpenDay(current => (current === day.weekday ? null : day.weekday))
              }
            />
            {day.enabled && openDay === day.weekday ? (
              <View style={styles.dayHours}>
                <HoursFields
                  startMinutes={day.startMinutes}
                  endMinutes={day.endMinutes}
                  onChange={(startMinutes, endMinutes) =>
                    updateDay(day.weekday, { startMinutes, endMinutes })
                  }
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </RowGroup>
  );
}

const useStyles = makeStyles(c => ({
  block: {
    gap: spacing.sm + 2,
  },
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
  dayHours: {
    paddingBottom: spacing.md,
  },
}));
