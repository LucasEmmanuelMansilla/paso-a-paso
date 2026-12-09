import React, { useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import { AccessibilityDisclosureModal } from '../components/AccessibilityDisclosure';
import { PermissionRow } from '../components/PermissionRow';
import { SamsungAccessibilityHint } from '../components/SamsungAccessibilityHint';
import { AppModal, RowGroup, Screen } from '../components/ui';
import { useMotionPermission } from '../hooks/useMotionPermission';
import { usePermissionStatus } from '../hooks/usePermissionStatus';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';
import { motionExplanation } from './setup/permissionsCopy';

/** Cuántos permisos de la lista faltan activar. */
export function missingPermissionCount(status: PermissionStatus): number {
  return [
    status.accessibility,
    status.overlay,
    status.activityRecognition || status.motion,
    status.exactAlarms,
  ].filter(granted => !granted).length;
}

export function PermissionsScreen() {
  const styles = useStyles();
  const { status, reload } = usePermissionStatus();
  const [a11yOpen, setA11yOpen] = useState(false);
  const motion = useMotionPermission(reload);
  const apiLevel = Platform.OS === 'android' ? Number(Platform.Version) : 0;

  return (
    <Screen safeTop={false} safeBottom>
      <AppModal
        visible={motion.step === 'explain'}
        onClose={motion.close}
        onAction={motion.request}
        title={t('permissions.motion')}
        body={motionExplanation(apiLevel)}
        actionLabel={t('common.continue')}
        closeLabel={t('common.later')}
      />
      <AppModal
        visible={motion.step === 'blocked'}
        onClose={motion.close}
        onAction={motion.openAppSettings}
        title={t('permissions.blockedTitle')}
        body={t('permissions.blockedBody')}
        actionLabel={t('setup.openSettings')}
        closeLabel={t('common.later')}
      />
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
            title={t('permissions.motion')}
            body={t('permissions.motionShort')}
            granted={Boolean(status?.activityRecognition || status?.motion)}
            onPress={motion.explain}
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
