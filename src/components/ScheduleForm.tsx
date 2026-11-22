import React from 'react';
import { Pressable } from 'react-native';
import { TimeField } from './TimeField';
import { Card, Muted, SwitchRow } from './ui';
import type { DaySchedule, ScheduleConfig } from '../domain/models';
import { isValidDayWindowRange } from '../domain/schedule';
import {
  applySharedScheduleWindow,
  sharedScheduleWindow,
} from '../domain/featureGates';
import { t, weekdayLabel } from '../i18n';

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
  const days = schedule.days.slice().sort((a, b) => a.weekday - b.weekday);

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
      <Muted>{t('schedule.autoHint')}</Muted>
      {days.map(day => (
        <DayScheduleCard
          key={day.weekday}
          day={day}
          schedule={schedule}
          onChange={onChange}
        />
      ))}
    </>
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
  const window = sharedScheduleWindow(schedule);

  const setDays = (nextDays: DaySchedule[]) => {
    const next = {
      ...schedule,
      days: nextDays,
      enabled: nextDays.some(item => item.enabled),
    };
    onChange(
      applySharedScheduleWindow(next, window.startMinutes, window.endMinutes),
    );
  };

  const updateWindow = (startMinutes: number, endMinutes: number | null) => {
    onChange({
      ...applySharedScheduleWindow(schedule, startMinutes, endMinutes),
      enabled: schedule.days.some(item => item.enabled),
    });
  };

  return (
    <>
      <Muted>{t('schedule.autoHint')}</Muted>
      {!showPlanLimits ? <Muted>{t('schedule.sharedWindowHint')}</Muted> : null}
      {showPlanLimits ? (
        onRequestUpgrade ? (
          <Pressable
            onPress={onRequestUpgrade}
            accessibilityRole="button"
            accessibilityLabel={t('plus.upgradeTitle')}>
            <Muted>{t('plus.scheduleShared')}</Muted>
          </Pressable>
        ) : (
          <Muted>{t('plus.scheduleShared')}</Muted>
        )
      ) : null}
      <Card>
        {days.map(day => (
          <SwitchRow
            key={day.weekday}
            title={weekdayLabel(day.weekday)}
            value={day.enabled}
            onValueChange={enabled => {
              setDays(
                schedule.days.map(item =>
                  item.weekday === day.weekday ? { ...item, enabled } : item,
                ),
              );
            }}
          />
        ))}
      </Card>
      <Card>
        <Muted>{t('schedule.sharedWindow')}</Muted>
        <Muted>{t('schedule.start')}</Muted>
        <TimeField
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
        <Muted>{t('schedule.end')}</Muted>
        <TimeField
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
      </Card>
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
    <Card>
      <SwitchRow
        title={weekdayLabel(day.weekday)}
        value={day.enabled}
        onValueChange={enabled => updateDay({ enabled })}
      />
      {day.enabled ? (
        <>
          <Muted>{t('schedule.start')}</Muted>
          <TimeField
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
          <Muted>{t('schedule.end')}</Muted>
          <TimeField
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
        </>
      ) : null}
    </Card>
  );
}
