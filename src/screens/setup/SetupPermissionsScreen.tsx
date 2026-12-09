import React, { useCallback, useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import { PermissionRow } from '../../components/PermissionRow';
import { AppModal, Muted, PrimaryButton, RowGroup } from '../../components/ui';
import { enableSystem } from '../../application/runtime';
import {
  areRuntimePermissionsGranted,
  permissionChecklist,
  SETUP_STEP_INDEX,
} from '../../domain/setupGate';
import { useMotionPermission } from '../../hooks/useMotionPermission';
import { nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { makeStyles, spacing } from '../../theme';
import { SetupFrame } from './SetupFrame';
import { motionExplanation } from './permissionsCopy';

export function SetupPermissionsScreen() {
  const permissions = useOnboardingStore(s => s.permissions);
  const setPermissions = useOnboardingStore(s => s.setPermissions);
  const unconfirmConversion = useOnboardingStore(s => s.unconfirmConversion);
  const confirmRuntimePermissions = useOnboardingStore(
    s => s.confirmRuntimePermissions,
  );
  const nativeAvailable = Boolean(nativeAppBlock);
  const checklist = permissionChecklist(permissions);
  const canContinue = areRuntimePermissionsGranted(
    permissions,
    nativeAvailable,
  );
  const [overlayOpen, setOverlayOpen] = useState(false);
  const styles = useStyles();

  const refreshAfterGrant = useCallback(() => {
    if (!nativeAppBlock) {
      setPermissions(null, true);
      return;
    }
    nativeAppBlock
      .getPermissionStatus()
      .then(status => setPermissions(status, true))
      .catch(() => setPermissions(null, true));
  }, [setPermissions]);

  const motion = useMotionPermission(refreshAfterGrant);
  const apiLevel = Platform.OS === 'android' ? Number(Platform.Version) : 0;

  // Cada permiso se explica antes de abrir el diálogo del sistema o Ajustes.
  return (
    <>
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
      <AppModal
        visible={overlayOpen}
        onClose={() => setOverlayOpen(false)}
        onAction={() => nativeAppBlock?.openOverlaySettings()}
        title={t('permissions.overlay')}
        body={t('disclosure.overlayBody')}
        actionLabel={t('setup.openSettings')}
        closeLabel={t('common.later')}
      />
      <SetupFrame
        step={SETUP_STEP_INDEX.permissions}
        title={t('setup.permsTitle')}
        onBack={unconfirmConversion}
        footer={
          <PrimaryButton
            label={t('common.continue')}
            disabled={!canContinue}
            onPress={() => {
              confirmRuntimePermissions();
              if (!nativeAvailable) {
                enableSystem(true).catch(() => undefined);
              }
            }}
          />
        }
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Muted>{t('setup.permsIntro')}</Muted>
          <RowGroup>
            <PermissionRow
              title={t('permissions.motion')}
              body={t('permissions.motionShort')}
              granted={checklist.motion}
              onPress={motion.explain}
            />
            <PermissionRow
              title={t('permissions.overlay')}
              body={t('permissions.overlayShort')}
              granted={checklist.overlay}
              onPress={() => setOverlayOpen(true)}
            />
          </RowGroup>
          {canContinue ? null : <Muted>{t('setup.permsMissing')}</Muted>}
        </ScrollView>
      </SetupFrame>
    </>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.lg,
  },
}));
