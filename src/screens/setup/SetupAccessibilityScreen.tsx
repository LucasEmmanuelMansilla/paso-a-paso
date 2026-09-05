import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import {
  AccessibilityConsentRow,
  AccessibilityDisclosureCopy,
} from '../../components/AccessibilityDisclosure';
import { SamsungAccessibilityHint } from '../../components/SamsungAccessibilityHint';
import { Chip, GhostButton, Muted, PrimaryButton } from '../../components/ui';
import { enableSystem } from '../../application/runtime';
import { permissionChecklist, SETUP_STEP_INDEX } from '../../domain/setupGate';
import { isSamsungDevice } from '../../infrastructure/device';
import { nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { spacing } from '../../theme';
import { SetupFrame } from './SetupFrame';

export function SetupAccessibilityScreen() {
  const permissions = useOnboardingStore(s => s.permissions);
  const unconfirmRuntimePermissions = useOnboardingStore(s => s.unconfirmRuntimePermissions);
  const confirmPermissions = useOnboardingStore(s => s.confirmPermissions);
  const granted = permissionChecklist(permissions).accessibility;
  const [checked, setChecked] = useState(false);

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.accessibility}
      title={t('disclosure.a11yTitle')}
      body={t('setup.a11yBody')}
      onBack={unconfirmRuntimePermissions}
      footer={
        <>
          <Chip
            label={granted ? t('setup.granted') : t('setup.pending')}
            tone={granted ? 'accent' : 'warn'}
          />
          <AccessibilityConsentRow checked={checked} onToggle={() => setChecked(value => !value)} />
          {!granted ? <SamsungAccessibilityHint /> : null}
          {!granted ? (
            <>
              {isSamsungDevice() ? null : <Muted>{t('setup.a11yNeedGrant')}</Muted>}
              <PrimaryButton
                label={t('disclosure.a11yAccept')}
                disabled={!checked}
                onPress={() => nativeAppBlock?.openAccessibilitySettings()}
              />
            </>
          ) : (
            <PrimaryButton
              label={t('setup.a11yContinue')}
              disabled={!checked}
              onPress={() => {
                confirmPermissions();
                enableSystem(true).catch(() => undefined);
              }}
            />
          )}
          {!granted ? (
            <GhostButton
              label={t('disclosure.a11yDecline')}
              onPress={() => confirmPermissions()}
            />
          ) : null}
        </>
      }>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
        <AccessibilityDisclosureCopy />
      </ScrollView>
    </SetupFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
});
