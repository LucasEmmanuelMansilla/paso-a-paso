import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppModal,
  Card,
  Chip,
  Field,
  GhostButton,
  Muted,
  PrimaryButton,
  Screen,
  SwitchRow,
  Title,
} from '../components/ui';
import { movePriority } from '../domain/priorityAllocation';
import { formatMinutes } from '../domain/format';
import { useAppsStore } from '../stores/appsStore';
import { pushNativePolicy } from '../application/runtime';
import type { BlockedApp } from '../domain/models';
import { startUnlock } from '../application/startUnlock';
import { appClock } from '../infrastructure/native/clock';
import { useCreditsStore } from '../stores/creditsStore';
import { useSessionStore } from '../stores/sessionStore';
import { notify } from '../infrastructure/notifications';
import { t } from '../i18n';
import { spacing } from '../theme';

export function AppsScreen() {
  const navigation = useNavigation();
  const apps = useAppsStore(s => s.apps);
  const setApps = useAppsStore(s => s.setApps);
  const upsert = useAppsStore(s => s.upsert);
  const [noCreditsOpen, setNoCreditsOpen] = useState(false);

  const move = (id: string, direction: 'up' | 'down') => {
    setApps(movePriority(apps, id, direction));
    pushNativePolicy().catch(() => undefined);
  };

  const unlock = async (app: BlockedApp) => {
    await appClock.refresh();
    const result = startUnlock({
      app,
      ledger: useCreditsStore.getState().ledger,
      sessions: useSessionStore.getState().sessions,
      clock: appClock,
    });
    useCreditsStore.getState().setLedger(result.ledger);
    useSessionStore.getState().setSessions(result.sessions);
    await pushNativePolicy();
    if (result.grantedMs <= 0) {
      setNoCreditsOpen(true);
      return;
    }
    await notify(app.displayName, `${t('lock.unlocked')} ${formatMinutes(result.grantedMs)}`);
  };

  return (
    <Screen>
      <AppModal
        visible={noCreditsOpen}
        onClose={() => setNoCreditsOpen(false)}
        eyebrow={t('home.credits')}
        chip={t('apps.noCreditsChip')}
        title={t('apps.noCreditsTitle')}
        body={t('apps.noCreditsBody')}
        actionLabel={t('apps.noCreditsCta')}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('apps.title')}</Title>
        <Muted>{t('apps.subtitle')}</Muted>
        {apps.length === 0 ? (
          <Card>
            <Muted>{t('apps.empty')}</Muted>
          </Card>
        ) : (
          apps
            .slice()
            .sort((a, b) => a.priority - b.priority)
            .map(app => (
              <Card key={app.id}>
                <SwitchRow
                  title={app.displayName}
                  subtitle={`${t('apps.priority', { priority: app.priority })} · ${t('apps.cost', { minutes: app.sessionCostMinutes })}`}
                  value={app.enabled}
                  onValueChange={enabled => {
                    upsert({ ...app, enabled });
                    pushNativePolicy().catch(() => undefined);
                  }}
                />
                <View style={styles.row}>
                  <Chip label={`#${app.priority}`} tone="accent" />
                  <GhostButton label={t('apps.up')} onPress={() => move(app.id, 'up')} />
                  <GhostButton label={t('apps.down')} onPress={() => move(app.id, 'down')} />
                </View>
                <GhostButton label={t('apps.useCredits')} onPress={() => unlock(app)} />
                <Field
                  keyboardType="number-pad"
                  value={String(app.sessionCostMinutes)}
                  onChangeText={value => {
                    const sessionCostMinutes = Math.max(1, Number(value) || 1);
                    upsert({ ...app, sessionCostMinutes });
                  }}
                />
              </Card>
            ))
        )}
        <PrimaryButton
          label={t('apps.pick')}
          onPress={() => navigation.navigate('AppPicker' as never)}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 48,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
