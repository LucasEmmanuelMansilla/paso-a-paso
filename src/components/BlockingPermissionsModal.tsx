import React, { useState } from 'react';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { t } from '../i18n';
import { usePermissionPromptStore } from '../stores/permissionPromptStore';
import { AccessibilityDisclosureModal } from './AccessibilityDisclosure';
import { AppModal } from './ui';

export function BlockingPermissionsModal() {
  const status = usePermissionPromptStore(s => s.status);
  const hide = usePermissionPromptStore(s => s.hide);
  const [a11yOpen, setA11yOpen] = useState(false);

  return (
    <>
      <AppModal
        visible={status != null}
        onClose={hide}
        onAction={() => {
          if (!status) {
            return;
          }
          if (!status.accessibility) {
            setA11yOpen(true);
            return;
          }
          openFirstMissingBlockingSetting(status);
        }}
        closeLabel={t('runtime.later')}
        title={t('runtime.permTitle')}
        body={status ? blockingPermissionPromptBody(status) : ''}
        actionLabel={
          status && !status.accessibility ? t('disclosure.continue') : t('setup.openSettings')
        }
      />
      <AccessibilityDisclosureModal
        visible={a11yOpen}
        onDecline={() => setA11yOpen(false)}
        onAccept={() => {
          setA11yOpen(false);
          nativeAppBlock?.openAccessibilitySettings();
        }}
      />
    </>
  );
}

function blockingPermissionPromptBody(status: PermissionStatus): string {
  if (!status.accessibility) {
    return status.overlay && status.usageStats
      ? t('runtime.permA11yBody')
      : t('runtime.permBody');
  }
  return t('runtime.permBodyOverlayUsage');
}

function openFirstMissingBlockingSetting(status: PermissionStatus): void {
  if (!status.overlay) {
    nativeAppBlock?.openOverlaySettings().catch(() => undefined);
    return;
  }
  if (!status.usageStats) {
    nativeAppBlock?.openUsageAccessSettings().catch(() => undefined);
  }
}
