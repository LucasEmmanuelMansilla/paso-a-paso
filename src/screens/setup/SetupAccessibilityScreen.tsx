import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import {
  AccessibilityConsentRow,
  AccessibilityDisclosureCopy,
} from '../../components/AccessibilityDisclosure';
import { SamsungAccessibilityHint } from '../../components/SamsungAccessibilityHint';
import { Muted, PrimaryButton, TextButton } from '../../components/ui';
import { enableSystem } from '../../application/runtime';
import { permissionChecklist, SETUP_STEP_INDEX } from '../../domain/setupGate';
import { isSamsungDevice } from '../../infrastructure/device';
import { nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { makeStyles, spacing } from '../../theme';
import { SetupFrame } from './SetupFrame';

/** El texto se muestra completo: Google Play lo exige antes de abrir Ajustes. */
export function SetupAccessibilityScreen() {
  const permissions = useOnboardingStore(s => s.permissions);
  const unconfirmRuntimePermissions = useOnboardingStore(s => s.unconfirmRuntimePermissions);
  const confirmPermissions = useOnboardingStore(s => s.confirmPermissions);
  const granted = permissionChecklist(permissions).accessibility;
  const [checked, setChecked] = useState(false);
  const styles = useStyles();

  return (
    <SetupFrame
      step={SETUP_STEP_INDEX.accessibility}
      title={t('disclosure.a11yTitle')}
      onBack={unconfirmRuntimePermissions}
      footer={
        <>
          <AccessibilityConsentRow checked={checked} onToggle={() => setChecked(value => !value)} />
          {granted ? (
            <PrimaryButton
              label={t('setup.a11yContinue')}
              disabled={!checked}
              onPress={() => {
                confirmPermissions();
                enableSystem(true).catch(() => undefined);
              }}
            />
          ) : (
            <>
              <PrimaryButton
                label={t('disclosure.a11yAccept')}
                disabled={!checked}
                onPress={() => nativeAppBlock?.openAccessibilitySettings()}
              />
              <TextButton center label={t('common.later')} onPress={() => confirmPermissions()} />
            </>
          )}
        </>
      }>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
        <AccessibilityDisclosureCopy />
        {granted ? null : isSamsungDevice() ? (
          <SamsungAccessibilityHint />
        ) : (
          <Muted>{t('setup.a11yNeedGrant')}</Muted>
        )}
      </ScrollView>
    </SetupFrame>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.md,
  },
}));
