import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { EmergencySheet } from '../components/EmergencySheet';
import { ListRow, RowGroup, Screen, SwitchRow, Title } from '../components/ui';
import { enableSystem } from '../application/runtime';
import { useEntitlement } from '../hooks/useEntitlement';
import { usePauseRequest } from '../hooks/usePauseRequest';
import { usePermissionStatus } from '../hooks/usePermissionStatus';
import { t } from '../i18n';
import { useSettingsStore } from '../stores/settingsStore';
import { makeStyles, spacing } from '../theme';
import { missingPermissionCount } from './PermissionsScreen';

function permissionsSummary(missing: number): string {
  if (missing === 0) {
    return t('settings.permissionsReady');
  }
  return missing === 1
    ? t('settings.permissionsOne')
    : t('settings.permissionsMany', { count: missing });
}

export function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const styles = useStyles();
  const systemEnabled = useSettingsStore(s => s.settings.systemEnabled);
  const entitlement = useEntitlement();
  const { status } = usePermissionStatus();
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const pause = usePauseRequest();
  const open = (screen: string) => () => navigation.navigate(screen as never);

  return (
    <Screen>
      <EmergencySheet visible={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('settings.title')}</Title>
        <RowGroup>
          <SwitchRow
            title={t('settings.system')}
            value={systemEnabled}
            onValueChange={value => {
              // Encender es inmediato (RF-07); apagar pasa por la conversación (RF-01).
              if (value) {
                enableSystem(true)
                  .then(result => {
                    if (result === 'needs_permissions') {
                      navigation.navigate('Permissions', { activate: true });
                    }
                  })
                  .catch(() => undefined);
              } else {
                pause.request('settings').catch(() => undefined);
              }
            }}
          />
          <ListRow title={t('settings.conversion')} chevron onPress={open('Conversion')} />
          <ListRow
            title={t('settings.permissions')}
            value={status ? permissionsSummary(missingPermissionCount(status)) : undefined}
            chevron
            onPress={open('Permissions')}
          />
          <ListRow
            title={t('settings.plus')}
            value={entitlement.plus ? t('settings.plusActive') : t('settings.plusFree')}
            chevron
            onPress={open('Paywall')}
          />
          <ListRow
            title={t('settings.pauseHistory')}
            chevron
            onPress={open('PauseHistory')}
          />
          <ListRow
            title={t('settings.agentPrivacy')}
            chevron
            onPress={open('AgentPrivacy')}
          />
          <ListRow
            title={t('settings.usageData')}
            chevron
            onPress={open('UsageData')}
          />
          <ListRow
            title={t('settings.emergency')}
            chevron
            onPress={() => setEmergencyOpen(true)}
          />
          <ListRow title={t('settings.legal')} chevron onPress={open('Legal')} />
        </RowGroup>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
}));
