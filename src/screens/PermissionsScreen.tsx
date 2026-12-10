import React, { useEffect, useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { markPermissionsRequested } from '../application/analytics';
import { AccessibilityDisclosureModal } from '../components/AccessibilityDisclosure';
import { PermissionRow } from '../components/PermissionRow';
import { SamsungAccessibilityHint } from '../components/SamsungAccessibilityHint';
import { AppModal, RowGroup, Screen } from '../components/ui';
import { useMotionPermission } from '../hooks/useMotionPermission';
import { usePermissionStatus } from '../hooks/usePermissionStatus';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { nativeAppBlock } from '../infrastructure/native/modules';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useActivationStore } from '../stores/activationStore';
import { useSettingsStore } from '../stores/settingsStore';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';
import { motionExplanation } from './permissionsCopy';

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
  const [overlayOpen, setOverlayOpen] = useState(false);
  const motion = useMotionPermission(reload);
  const apiLevel = Platform.OS === 'android' ? Number(Platform.Version) : 0;
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Permissions'>>();
  const systemEnabled = useSettingsStore(s => s.settings.systemEnabled);

  // Si se llegó desde «Activar», al encenderse el bloqueo se vuelve a «Hoy» (RF-06).
  useEffect(() => {
    if (params?.activate && systemEnabled && navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [params?.activate, systemEnabled, navigation]);

  // Salir de Permisos olvida la intención de activar. Ir a Ajustes del sistema
  // no desmonta la pantalla, así que la intención sigue mientras tanto.
  useEffect(() => () => useActivationStore.getState().setPending(false), []);

  return (
    <Screen safeTop={false} safeBottom>
      <AppModal
        visible={overlayOpen}
        onClose={() => setOverlayOpen(false)}
        onAction={() => {
          markPermissionsRequested('overlay');
          nativeAppBlock?.openOverlaySettings();
        }}
        title={t('permissions.overlay')}
        body={t('disclosure.overlayBody')}
        actionLabel={t('setup.openSettings')}
        closeLabel={t('common.later')}
      />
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
          markPermissionsRequested('accessibility');
          nativeAppBlock?.openAccessibilitySettings();
        }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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
            onPress={() => setOverlayOpen(true)}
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
            onPress={() => {
              markPermissionsRequested('exact_alarms');
              nativeAppBlock?.openExactAlarmSettings();
            }}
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
