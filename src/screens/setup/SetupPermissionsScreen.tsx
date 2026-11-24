import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { AppModal, AppText, Card, GhostButton, Icon, Muted, PrimaryButton } from '../../components/ui';
import { enableSystem } from '../../application/runtime';
import {
  areRuntimePermissionsGranted,
  permissionChecklist,
  SETUP_STEP_INDEX,
} from '../../domain/setupGate';
import { nativeActivity, nativeAppBlock } from '../../infrastructure/native/modules';
import { t } from '../../i18n';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { makeStyles, spacing, useTheme } from '../../theme';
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
  const styles = useStyles();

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

  const requests = {
    motion: {
      title: t('disclosure.motionTitle'),
      body: t('disclosure.motionBody'),
      action: () => {
        nativeActivity?.requestPermissions().then(() => refreshAfterGrant());
      },
    },
    overlay: {
      title: t('disclosure.overlayTitle'),
      body: t('disclosure.overlayBody'),
      action: () => nativeAppBlock?.openOverlaySettings(),
    },
    usage: {
      title: t('disclosure.usageTitle'),
      body: t('disclosure.usageBody'),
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
        actionLabel={t('disclosure.continue')}
        closeLabel={t('runtime.later')}
      />
      <SetupFrame
        step={SETUP_STEP_INDEX.permissions}
        title={t('setup.permsTitle')}
        body={t('setup.permsBody')}
        onBack={unconfirmConversion}
        footer={
          <>
            {!canContinue ? <Muted small>{t('setup.permsNeedRuntime')}</Muted> : null}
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
            onPress={() => setPending(requests.motion)}
          />
          <PermissionCard
            title={t('settings.overlay')}
            body={t('disclosure.overlayBody')}
            granted={checklist.overlay}
            onPress={() => setPending(requests.overlay)}
          />
          <PermissionCard
            title={t('settings.usage')}
            body={t('disclosure.usageBody')}
            granted={checklist.usageStats}
            onPress={() => setPending(requests.usage)}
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
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <Card style={styles.card}>
      <View style={styles.permHeader}>
        <View style={[styles.mark, granted ? styles.markOn : null]}>
          <Icon
            name={granted ? 'check' : 'lock'}
            size={16}
            color={granted ? c.bg : c.ink}
            strokeWidth={2.2}
          />
        </View>
        <AppText variant="subtitle" style={styles.permTitle}>
          {title}
        </AppText>
        <AppText variant="caption" tone={granted ? 'ink' : 'muted'}>
          {granted ? t('setup.granted') : t('setup.pending')}
        </AppText>
      </View>
      <Muted small>{body}</Muted>
      {!granted ? <GhostButton label={t('setup.openSettings')} onPress={onPress} /> : null}
    </Card>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.sm + 2,
    paddingBottom: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
  permHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.sunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markOn: {
    backgroundColor: c.ink,
  },
  permTitle: {
    flex: 1,
  },
}));
