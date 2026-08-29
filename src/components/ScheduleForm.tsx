import React from 'react';
import { TimeField } from './TimeField';
import { Card, Muted, SwitchRow } from './ui';
import { pushNativePolicy, syncAlarms } from '../application/runtime';
import type { DaySchedule, ScheduleConfig } from '../domain/models';
import { isValidDayWindowRange } from '../domain/schedule';
import { t, weekdayLabel } from '../i18n';
import { useScheduleStore } from '../stores/scheduleStore';

export function ScheduleForm() {
  const schedule = useScheduleStore(s => s.schedule);
  const setSchedule = useScheduleStore(s => s.setSchedule);

  const commit = (next: ScheduleConfig) => {
    setSchedule(next);
    pushNativePolicy().catch(() => undefined);
    syncAlarms().catch(() => undefined);
  };

  return (
    <>
      <Card>
        <SwitchRow
          title={t('schedule.auto')}
          subtitle={t('schedule.autoHint')}
          value={schedule.enabled}
          onValueChange={enabled => commit({ ...schedule, enabled })}
        />
      </Card>
      {schedule.days
        .slice()
        .sort((a, b) => a.weekday - b.weekday)
        .map(day => (
          <DayScheduleCard
            key={day.weekday}
            day={day}
            schedule={schedule}
            onCommit={commit}
          />
        ))}
    </>
  );
}

function DayScheduleCard({
  day,
  schedule,
  onCommit,
}: {
  day: DaySchedule;
  schedule: ScheduleConfig;
  onCommit: (next: ScheduleConfig) => void;
}) {
  const updateDay = (patch: Partial<DaySchedule>) =>
    onCommit({
      ...schedule,
      days: schedule.days.map(item =>
        item.weekday === day.weekday ? { ...item, ...patch } : item,
      ),
    });

  return (
    <Card>
      <SwitchRow
        title={weekdayLabel(day.weekday)}
        value={day.enabled}
        onValueChange={enabled => updateDay({ enabled })}
      />
      <Muted>{t('schedule.start')}</Muted>
      <TimeField
        minutes={day.startMinutes}
        invalidMessage={t('schedule.invalidRange')}
        isAllowed={startMinutes => isValidDayWindowRange(startMinutes, day.endMinutes)}
        onCommit={startMinutes => {
          if (startMinutes == null || !isValidDayWindowRange(startMinutes, day.endMinutes)) {
            return;
          }
          updateDay({ startMinutes });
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
          updateDay({ endMinutes });
        }}
      />
    </Card>
  );
}
