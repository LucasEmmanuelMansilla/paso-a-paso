import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { AccessibilityDisclosureModal } from '../components/AccessibilityDisclosure';
import { PermissionRow } from '../components/PermissionRow';
import { SamsungAccessibilityHint } from '../components/SamsungAccessibilityHint';
import { RowGroup, Screen } from '../components/ui';
import { usePermissionStatus } from '../hooks/usePermissionStatus';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { nativeActivity, nativeAppBlock } from '../infrastructure/native/modules';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

/** Cuántos permisos de la lista faltan activar. */
export function missingPermissionCount(status: PermissionStatus): number {
  return [
    status.accessibility,
    status.overlay,
    status.usageStats,
    status.activityRecognition || status.motion,
    status.exactAlarms,
  ].filter(granted => !granted).length;
}

export function PermissionsScreen() {
  const styles = useStyles();
  const { status, reload } = usePermissionStatus();
  const [a11yOpen, setA11yOpen] = useState(false);

  return (
    <Screen safeTop={false} safeBottom>
      <AccessibilityDisclosureModal
        visible={a11yOpen}
        onDecline={() => setA11yOpen(false)}
        onAccept={() => {
          setA11yOpen(false);
          nativeAppBlock?.openAccessibilitySettings();
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <RowGroup>
          <PermissionRow
            title={t('permissions.accessibility')}
            body={t('permissions.accessibilityShort')}
            granted={Boolean(status?.accessibility)}
            onPress={() => setA11yOpen(true)}
          />
          <PermissionRow
            title={t('permissions.overlay')}
            body={t('permissions.overlayShort')}
            granted={Boolean(status?.overlay)}
            onPress={() => nativeAppBlock?.openOverlaySettings()}
          />
          <PermissionRow
            title={t('permissions.usage')}
            body={t('permissions.usageShort')}
            granted={Boolean(status?.usageStats)}
            onPress={() => nativeAppBlock?.openUsageAccessSettings()}
          />
          <PermissionRow
            title={t('permissions.motion')}
            body={t('permissions.motionShort')}
            granted={Boolean(status?.activityRecognition || status?.motion)}
            onPress={() => {
              nativeActivity
                ?.requestPermissions()
                .then(reload)
                .catch(() => undefined);
            }}
          />
          <PermissionRow
            title={t('permissions.alarms')}
            body={t('permissions.alarmsShort')}
            granted={Boolean(status?.exactAlarms)}
            onPress={() => nativeAppBlock?.openExactAlarmSettings()}
          />
        </RowGroup>
        {status && !status.accessibility ? <SamsungAccessibilityHint /> : null}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
}));
