import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Chip, Field, Muted, Screen, Title } from '../components/ui';
import { nativeAppBlock } from '../infrastructure/native/modules';
import type { InstalledApp } from '../infrastructure/activity/types';
import { useAppsStore } from '../stores/appsStore';
import { pushNativePolicy } from '../application/runtime';
import { t } from '../i18n';
import { colors, spacing, type } from '../theme';
import {
  filterInstalledApps,
  mergeInstalledWithSuggestions,
} from './appPickerList';

export function AppPickerList() {
  const [query, setQuery] = useState('');
  const [installed, setInstalled] = useState<InstalledApp[]>([]);
  const apps = useAppsStore(s => s.apps);
  const upsert = useAppsStore(s => s.upsert);
  const remove = useAppsStore(s => s.remove);

  useEffect(() => {
    nativeAppBlock
      ?.getInstalledApps()
      .then(list => {
        if (list.length > 0) {
          setInstalled(list);
        }
      })
      .catch(() => undefined);
  }, []);

  const filtered = useMemo(
    () => filterInstalledApps(mergeInstalledWithSuggestions(installed), query),
    [installed, query],
  );

  const toggle = (app: InstalledApp) => {
    const existing = apps.find(item => item.packageName === app.packageName);
    if (existing?.enabled) {
      remove(existing.id);
    } else if (existing) {
      upsert({ ...existing, enabled: true });
    } else {
      upsert({
        id: app.packageName,
        packageName: app.packageName,
        displayName: app.displayName,
        enabled: true,
        priority: apps.length + 1,
        sessionCostMinutes: 10,
      });
    }
    pushNativePolicy().catch(() => undefined);
  };

  return (
    <>
      <Field
        placeholder={t('picker.search')}
        value={query}
        onChangeText={setQuery}
      />
      {filtered.map(app => {
        const selected = apps.some(item => item.packageName === app.packageName);
        return (
          <Pressable key={app.packageName} onPress={() => toggle(app)}>
            <Card>
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Text style={styles.name}>{app.displayName}</Text>
                  <Muted>{app.packageName}</Muted>
                </View>
                <Chip
                  label={selected ? t('picker.added') : t('picker.add')}
                  tone={selected ? 'accent' : 'muted'}
                />
              </View>
            </Card>
          </Pressable>
        );
      })}
    </>
  );
}

export function AppPickerScreen() {
  return (
    <Screen safeTop={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <Title>{t('picker.title')}</Title>
        <AppPickerList />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.sm,
    paddingBottom: 40,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  grow: {
    flex: 1,
  },
  name: {
    ...type.subtitle,
    fontSize: 16,
    color: colors.ink,
  },
});
