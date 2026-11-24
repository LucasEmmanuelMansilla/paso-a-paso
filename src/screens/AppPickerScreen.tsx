import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AppText, Field, Icon, Muted, Screen } from '../components/ui';
import { AppBadge } from '../components/AppBadge';
import { useUpgradePlanModal } from '../components/UpgradePlanModal';
import { nativeAppBlock } from '../infrastructure/native/modules';
import type { InstalledApp } from '../infrastructure/activity/types';
import { useAppsStore } from '../stores/appsStore';
import { pushNativePolicy } from '../application/runtime';
import { canAddEnabledApp, canEnableApp, enabledCount } from '../domain/featureGates';
import { FREE_MAX_ENABLED_APPS } from '../domain/plans';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { makeStyles, spacing, useTheme } from '../theme';
import {
  filterInstalledApps,
  mergeInstalledWithSuggestions,
} from './appPickerList';

/** «2 de 3 elegidas». En Plus no hay límite, así que no hay nada que contar. */
export function usePickerCount(): string | null {
  const apps = useAppsStore(s => s.apps);
  const entitlement = useEntitlement();
  if (entitlement.plus) {
    return null;
  }
  return t('picker.count', { count: enabledCount(apps), max: FREE_MAX_ENABLED_APPS });
}

export function AppPickerList({
  offerUpgrade = true,
}: {
  offerUpgrade?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [installed, setInstalled] = useState<InstalledApp[]>([]);
  const apps = useAppsStore(s => s.apps);
  const upsert = useAppsStore(s => s.upsert);
  const remove = useAppsStore(s => s.remove);
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const styles = useStyles();
  const { c } = useTheme();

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

  const denyAdd = () => {
    if (offerUpgrade) {
      upgrade.requestUpgrade('apps');
    }
  };

  const toggle = (app: InstalledApp) => {
    const existing = apps.find(item => item.packageName === app.packageName);
    if (existing?.enabled) {
      remove(existing.id);
    } else if (existing) {
      if (!canEnableApp(apps, existing.id, entitlement.plus)) {
        denyAdd();
        return;
      }
      upsert({ ...existing, enabled: true });
    } else {
      if (!canAddEnabledApp(apps, entitlement.plus)) {
        denyAdd();
        return;
      }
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
      {offerUpgrade ? upgrade.modal : null}
      <View style={styles.search}>
        <View style={styles.searchIcon} pointerEvents="none">
          <Icon name="search" size={18} color={c.muted} />
        </View>
        <Field
          placeholder={t('picker.search')}
          accessibilityLabel={t('picker.search')}
          value={query}
          onChangeText={setQuery}
          style={styles.searchField}
        />
      </View>
      <View>
        {filtered.map((app, index) => {
          const selected = apps.some(
            item => item.packageName === app.packageName && item.enabled,
          );
          return (
            <Pressable
              key={app.packageName}
              onPress={() => toggle(app)}
              accessibilityRole="checkbox"
              accessibilityLabel={app.displayName}
              accessibilityState={{ checked: selected }}
              style={({ pressed }) => [
                styles.row,
                index > 0 ? styles.rowRule : null,
                pressed ? styles.pressed : null,
              ]}>
              <AppBadge name={app.displayName} />
              <AppText variant="subtitle" style={styles.grow}>
                {app.displayName}
              </AppText>
              <View style={[styles.check, selected ? styles.checkOn : null]}>
                {selected ? <Icon name="check" size={16} color={c.bg} strokeWidth={2.4} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

export function AppPickerScreen() {
  const styles = useStyles();
  const count = usePickerCount();
  return (
    <Screen safeTop={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {count ? <Muted>{count}</Muted> : null}
        <AppPickerList />
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  search: {
    justifyContent: 'center',
  },
  searchField: {
    paddingLeft: 42,
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    minHeight: 60,
  },
  rowRule: {
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  pressed: {
    opacity: 0.75,
  },
  grow: {
    flex: 1,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: c.tick,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    backgroundColor: c.ink,
    borderColor: c.ink,
  },
}));
