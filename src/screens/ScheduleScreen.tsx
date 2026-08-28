import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Card, Field, Muted, Screen, SwitchRow, Title } from '../components/ui';
import { formatTimeMinutes, maskClockInput, parseTimeMinutes } from '../domain/format';
import { useScheduleStore } from '../stores/scheduleStore';
import { pushNativePolicy, syncAlarms } from '../application/runtime';
import { t, weekdayLabel } from '../i18n';
import { spacing } from '../theme';

export function ScheduleForm() {
  const schedule = useScheduleStore(s => s.schedule);
  const setSchedule = useScheduleStore(s => s.setSchedule);

  const commit = (next: typeof schedule) => {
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
          <Card key={day.weekday}>
            <SwitchRow
              title={weekdayLabel(day.weekday)}
              value={day.enabled}
              onValueChange={enabled =>
                commit({
                  ...schedule,
                  days: schedule.days.map(item =>
                    item.weekday === day.weekday ? { ...item, enabled } : item,
                  ),
                })
              }
            />
            <Muted>{t('schedule.start')}</Muted>
            <TimeField
              minutes={day.startMinutes}
              onCommit={startMinutes => {
                if (startMinutes == null) {
                  return;
                }
                commit({
                  ...schedule,
                  days: schedule.days.map(item =>
                    item.weekday === day.weekday ? { ...item, startMinutes } : item,
                  ),
                });
              }}
            />
            <Muted>{t('schedule.end')}</Muted>
            <TimeField
              minutes={day.endMinutes}
              allowEmpty
              placeholder={t('schedule.endPlaceholder')}
              onCommit={endMinutes =>
                commit({
                  ...schedule,
                  days: schedule.days.map(item =>
                    item.weekday === day.weekday ? { ...item, endMinutes } : item,
                  ),
                })
              }
            />
          </Card>
        ))}
    </>
  );
}

function TimeField({
  minutes,
  allowEmpty = false,
  placeholder,
  onCommit,
}: {
  minutes: number | null;
  allowEmpty?: boolean;
  placeholder?: string;
  onCommit: (minutes: number | null) => void;
}) {
  const formatted = minutes == null ? '' : formatTimeMinutes(minutes);
  const [text, setText] = useState(formatted);
  const [focused, setFocused] = useState(false);
  const textRef = useRef(text);
  textRef.current = text;

  useEffect(() => {
    if (!focused) {
      textRef.current = formatted;
      setText(formatted);
    }
  }, [formatted, focused]);

  return (
    <Field
      value={text}
      placeholder={placeholder}
      keyboardType="number-pad"
      inputMode="numeric"
      maxLength={5}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        const current = textRef.current;
        if (allowEmpty && current.trim() === '') {
          onCommit(null);
          textRef.current = '';
          setText('');
          return;
        }
        const parsed = parseTimeMinutes(current);
        const next = parsed != null ? formatTimeMinutes(parsed) : formatted;
        textRef.current = next;
        setText(next);
      }}
      onChangeText={raw => {
        const next = maskClockInput(raw, textRef.current);
        textRef.current = next;
        setText(next);
        if (allowEmpty && next === '') {
          onCommit(null);
          return;
        }
        const parsed = parseTimeMinutes(next);
        if (parsed != null) {
          onCommit(parsed);
        }
      }}
    />
  );
}

export function ScheduleScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('schedule.title')}</Title>
        <ScheduleForm />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 40,
  },
});
