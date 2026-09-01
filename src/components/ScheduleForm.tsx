import React from 'react';
import { TimeField } from './TimeField';
import { Card, Muted, SwitchRow } from './ui';
import type { DaySchedule, ScheduleConfig } from '../domain/models';
import { isValidDayWindowRange } from '../domain/schedule';
import {
  applySharedScheduleWindow,
} from '../domain/featureGates';
import { t, weekdayLabel } from '../i18n';

export function ScheduleForm({
  schedule,
  onChange,
  plus,
}: {
  schedule: ScheduleConfig;
  onChange: (next: ScheduleConfig) => void;
  plus: boolean;
}) {
  return (
    <>
      <Muted>{t('schedule.autoHint')}</Muted>
      {!plus ? <Muted>{t('plus.scheduleShared')}</Muted> : null}
      {schedule.days
        .slice()
        .sort((a, b) => a.weekday - b.weekday)
        .map(day => (
          <DayScheduleCard
            key={day.weekday}
            day={day}
            schedule={schedule}
            onChange={onChange}
            plus={plus}
          />
        ))}
    </>
  );
}

function DayScheduleCard({
  day,
  schedule,
  onChange,
  plus,
}: {
  day: DaySchedule;
  schedule: ScheduleConfig;
  onChange: (next: ScheduleConfig) => void;
  plus: boolean;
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

  const updateWindow = (startMinutes: number, endMinutes: number | null) => {
    if (plus) {
      updateDay({ startMinutes, endMinutes });
      return;
    }
    onChange({
      ...applySharedScheduleWindow(schedule, startMinutes, endMinutes),
      enabled: schedule.days.some(item => item.enabled),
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
              updateWindow(startMinutes, day.endMinutes);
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
              updateWindow(day.startMinutes, endMinutes);
            }}
          />
        </>
      ) : null}
    </Card>
  );
}
