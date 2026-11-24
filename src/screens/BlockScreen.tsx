import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppBadge } from '../components/AppBadge';
import { AppDetailSheet } from '../components/AppDetailSheet';
import {
  ListRow,
  Muted,
  RowGroup,
  Screen,
  SplitSwitchRow,
  TextButton,
  Title,
} from '../components/ui';
import { useUpgradePlanModal } from '../components/UpgradePlanModal';
import { pushNativePolicy } from '../application/runtime';
import { canEnableApp, scheduleForPlan } from '../domain/featureGates';
import type { BlockedApp } from '../domain/models';
import { sortByPriority } from '../domain/priorityAllocation';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { useAppsStore } from '../stores/appsStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { makeStyles, spacing } from '../theme';
import { scheduleSummary } from '../components/scheduleSummary';

/** Qué se bloquea y cuándo. */
export function BlockScreen() {
  const navigation = useNavigation();
  const styles = useStyles();
  const apps = useAppsStore(s => s.apps);
  const upsert = useAppsStore(s => s.upsert);
  const schedule = useScheduleStore(s => s.schedule);
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const [openId, setOpenId] = useState<string | null>(null);
  const openApp = apps.find(app => app.id === openId) ?? null;
  const summary = scheduleSummary(scheduleForPlan(schedule, entitlement.plus));

  const toggle = (app: BlockedApp, enabled: boolean) => {
    if (enabled && !canEnableApp(apps, app.id, entitlement.plus)) {
      upgrade.requestUpgrade('apps');
      return;
    }
    upsert({ ...app, enabled });
    pushNativePolicy().catch(() => undefined);
  };

  return (
    <Screen>
      {upgrade.modal}
      <AppDetailSheet
        app={openApp}
        onClose={() => setOpenId(null)}
        onUpgrade={() => {
          // Una hoja a la vez: primero se cierra el detalle.
          setOpenId(null);
          setTimeout(() => upgrade.requestUpgrade('minutes'), 150);
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('block.title')}</Title>

        <View style={styles.group}>
          {apps.length > 0 ? (
            <RowGroup title={t('block.apps')}>
              {sortByPriority(apps).map(app => (
                <SplitSwitchRow
                  key={app.id}
                  title={app.displayName}
                  leading={<AppBadge name={app.displayName} />}
                  value={app.enabled}
                  switchLabel={t('block.toggle', { app: app.displayName })}
                  onValueChange={enabled => toggle(app, enabled)}
                  onPress={() => setOpenId(app.id)}
                />
              ))}
            </RowGroup>
          ) : (
            <Muted>{t('block.empty')}</Muted>
          )}
          <TextButton
            label={t('block.add')}
            onPress={() => navigation.navigate('AppPicker' as never)}
          />
        </View>

        <RowGroup title={t('block.schedule')}>
          <ListRow
            title={summary.days}
            subtitle={summary.hours || undefined}
            chevron
            onPress={() => navigation.navigate('Schedule' as never)}
          />
        </RowGroup>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  group: {
    gap: spacing.sm,
  },
}));
