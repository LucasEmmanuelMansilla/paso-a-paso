import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { PermissionRow } from '../../components/PermissionRow';
import { AppModal, PrimaryButton, RowGroup } from '../../components/ui';
import { enableSystem } from '../../application/runtime';
import {
  areRuntimePermissionsGranted,
  permissionChecklist,
  SETUP_STEP_INDEX,
} from '../../domain/setupGate';
import { nativeActivity, nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { SetupFrame } from './SetupFrame';

type Request = {
  title: string;
  body: string;
  action: () => void;
  actionLabel: string;
};

export function SetupPermissionsScreen() {
  const permissions = useOnboardingStore(s => s.permissions);
  const setPermissions = useOnboardingStore(s => s.setPermissions);
  const unconfirmConversion = useOnboardingStore(s => s.unconfirmConversion);
  const confirmRuntimePermissions = useOnboardingStore(s => s.confirmRuntimePermissions);
  const nativeAvailable = Boolean(nativeAppBlock);
  const checklist = permissionChecklist(permissions);
  const canContinue = areRuntimePermissionsGranted(permissions, nativeAvailable);
  const [pending, setPending] = useState<Request | null>(null);

  const refreshAfterGrant = () => {
    if (!nativeAppBlock) {
      setPermissions(null, true);
      return;
    }
    nativeAppBlock
      .getPermissionStatus()
      .then(status => setPermissions(status, true))
      .catch(() => setPermissions(null, true));
  };

  // La explicación completa se muestra antes de cada permiso del sistema (lo exige Google Play).
  const requests = {
    motion: {
      title: t('permissions.motion'),
      body: t('disclosure.motionBody'),
      actionLabel: t('common.continue'),
      action: () => {
        nativeActivity?.requestPermissions().then(() => refreshAfterGrant());
      },
    },
    overlay: {
      title: t('permissions.overlay'),
      body: t('disclosure.overlayBody'),
      actionLabel: t('setup.openSettings'),
      action: () => nativeAppBlock?.openOverlaySettings(),
    },
    usage: {
      title: t('permissions.usage'),
      body: t('disclosure.usageBody'),
      actionLabel: t('setup.openSettings'),
      action: () => nativeAppBlock?.openUsageAccessSettings(),
    },
  };

  return (
    <>
      <AppModal
        visible={pending != null}
        onClose={() => setPending(null)}
        onAction={pending?.action}
        title={pending?.title ?? ''}
        body={pending?.body ?? ''}
        actionLabel={pending?.actionLabel ?? ''}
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
        }>
        <ScrollView showsVerticalScrollIndicator={false}>
          <RowGroup>
            <PermissionRow
              title={t('permissions.motion')}
              body={t('permissions.motionShort')}
              granted={checklist.motion}
              onPress={() => setPending(requests.motion)}
            />
            <PermissionRow
              title={t('permissions.overlay')}
              body={t('permissions.overlayShort')}
              granted={checklist.overlay}
              onPress={() => setPending(requests.overlay)}
            />
            <PermissionRow
              title={t('permissions.usage')}
              body={t('permissions.usageShort')}
              granted={checklist.usageStats}
              onPress={() => setPending(requests.usage)}
            />
          </RowGroup>
        </ScrollView>
      </SetupFrame>
    </>
  );
}
