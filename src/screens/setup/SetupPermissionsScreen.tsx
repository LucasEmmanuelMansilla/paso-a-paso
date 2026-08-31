import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppModal, Card, Chip, GhostButton, Muted, PrimaryButton, Title } from '../../components/ui';
import { enableSystem } from '../../application/runtime';
import {
  areRuntimePermissionsGranted,
  permissionChecklist,
  SETUP_STEP_INDEX,
} from '../../domain/setupGate';
import { nativeActivity, nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { spacing } from '../../theme';
import { SetupFrame } from './SetupFrame';

type PendingConfirm = {
  title: string;
  body: string;
  action: () => void;
} | null;

export function SetupPermissionsScreen() {
  const permissions = useOnboardingStore(s => s.permissions);
  const setPermissions = useOnboardingStore(s => s.setPermissions);
  const unconfirmConversion = useOnboardingStore(s => s.unconfirmConversion);
  const confirmRuntimePermissions = useOnboardingStore(s => s.confirmRuntimePermissions);
  const nativeAvailable = Boolean(nativeAppBlock);
  const checklist = permissionChecklist(permissions);
  const canContinue = areRuntimePermissionsGranted(permissions, nativeAvailable);
  const [pending, setPending] = useState<PendingConfirm>(null);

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

  return (
    <>
      <AppModal
        visible={pending != null}
        onClose={() => setPending(null)}
        onAction={() => pending?.action()}
        chip={t('setup.pending')}
        title={pending?.title ?? ''}
        body={pending?.body ?? ''}
        actionLabel={t('disclosure.continue')}
      />
      <SetupFrame
        step={SETUP_STEP_INDEX.permissions}
        title={t('setup.permsTitle')}
        body={t('setup.permsBody')}
        onBack={unconfirmConversion}
        footer={
          <>
            {!canContinue ? <Muted>{t('setup.permsNeedRuntime')}</Muted> : null}
            <PrimaryButton
              label={t('setup.permsContinue')}
              disabled={!canContinue}
              onPress={() => {
                confirmRuntimePermissions();
                if (!nativeAvailable) {
                  enableSystem(true).catch(() => undefined);
                }
              }}
            />
          </>
        }>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <PermissionCard
            title={t('settings.motion')}
            body={t('disclosure.motionBody')}
            granted={checklist.motion}
            onPress={() =>
              setPending({
                title: t('disclosure.motionTitle'),
                body: t('disclosure.motionBody'),
                action: () => {
                  nativeActivity?.requestPermissions().then(() => refreshAfterGrant());
                },
              })
            }
          />
          <PermissionCard
            title={t('settings.overlay')}
            body={t('disclosure.overlayBody')}
            granted={checklist.overlay}
            onPress={() =>
              setPending({
                title: t('disclosure.overlayTitle'),
                body: t('disclosure.overlayBody'),
                action: () => nativeAppBlock?.openOverlaySettings(),
              })
            }
          />
          <PermissionCard
            title={t('settings.usage')}
            body={t('disclosure.usageBody')}
            granted={checklist.usageStats}
            onPress={() =>
              setPending({
                title: t('disclosure.usageTitle'),
                body: t('disclosure.usageBody'),
                action: () => nativeAppBlock?.openUsageAccessSettings(),
              })
            }
          />
        </ScrollView>
      </SetupFrame>
    </>
  );
}

function PermissionCard({
  title,
  body,
  granted,
  onPress,
}: {
  title: string;
  body: string;
  granted: boolean;
  onPress: () => void;
}) {
  return (
    <Card>
      <View style={styles.permHeader}>
        <Title style={styles.permTitle}>{title}</Title>
        <Chip
          label={granted ? t('setup.granted') : t('setup.pending')}
          tone={granted ? 'accent' : 'warn'}
        />
      </View>
      <Muted>{body}</Muted>
      {!granted ? <GhostButton label={t('setup.openSettings')} onPress={onPress} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  permHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  permTitle: {
    fontSize: 16,
    flex: 1,
  },
});
