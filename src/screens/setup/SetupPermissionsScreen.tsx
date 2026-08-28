import React, { useCallback, useEffect } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Card, Chip, GhostButton, Muted, PrimaryButton, Title } from '../../components/ui';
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

export function SetupPermissionsScreen() {
  const permissions = useOnboardingStore(s => s.permissions);
  const setPermissions = useOnboardingStore(s => s.setPermissions);
  const unconfirmConversion = useOnboardingStore(s => s.unconfirmConversion);
  const confirmRuntimePermissions = useOnboardingStore(s => s.confirmRuntimePermissions);
  const nativeAvailable = Boolean(nativeAppBlock);
  const checklist = permissionChecklist(permissions);
  const canContinue = areRuntimePermissionsGranted(permissions, nativeAvailable);

  const reload = useCallback(() => {
    if (!nativeAppBlock) {
      setPermissions(null, true);
      return;
    }
    nativeAppBlock
      .getPermissionStatus()
      .then(status => setPermissions(status, true))
      .catch(() => setPermissions(null, true));
  }, [setPermissions]);

  useEffect(() => {
    reload();
  }, [reload]);

  const confirmThen = (title: string, body: string, action: () => void) => {
    Alert.alert(title, body, [
      { text: t('runtime.later'), style: 'cancel' },
      { text: t('disclosure.continue'), onPress: action },
    ]);
  };

  return (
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
            confirmThen(t('disclosure.motionTitle'), t('disclosure.motionBody'), () => {
              nativeActivity?.requestPermissions().then(() => reload());
            })
          }
        />
        <PermissionCard
          title={t('settings.overlay')}
          body={t('disclosure.overlayBody')}
          granted={checklist.overlay}
          onPress={() =>
            confirmThen(t('disclosure.overlayTitle'), t('disclosure.overlayBody'), () =>
              nativeAppBlock?.openOverlaySettings(),
            )
          }
        />
        <PermissionCard
          title={t('settings.usage')}
          body={t('disclosure.usageBody')}
          granted={checklist.usageStats}
          onPress={() =>
            confirmThen(t('disclosure.usageTitle'), t('disclosure.usageBody'), () =>
              nativeAppBlock?.openUsageAccessSettings(),
            )
          }
        />
        <GhostButton label={t('settings.refresh')} onPress={reload} />
      </ScrollView>
    </SetupFrame>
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
