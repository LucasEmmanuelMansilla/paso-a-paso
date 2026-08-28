import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { nextSetupStep } from '../domain/setupGate';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { useAppsStore } from '../stores/appsStore';
import { useOnboardingStore } from '../stores/onboardingStore';
import { useScheduleStore } from '../stores/scheduleStore';

const nativeAvailable = Boolean(nativeAppBlock);

export function useSetupGate() {
  const schedule = useScheduleStore(s => s.schedule);
  const apps = useAppsStore(s => s.apps);
  const onboarding = useOnboardingStore(s => s.progress);
  const permissions = useOnboardingStore(s => s.permissions);
  const permissionsKnown = useOnboardingStore(s => s.permissionsKnown);
  const setPermissions = useOnboardingStore(s => s.setPermissions);

  const reloadPermissions = useCallback(() => {
    if (!nativeAppBlock) {
      setPermissions(null, true);
      return;
    }
    nativeAppBlock
      .getPermissionStatus()
      .then(status => {
        setPermissions(status, true);
      })
      .catch(() => {
        setPermissions(null, true);
      });
  }, [setPermissions]);

  useEffect(() => {
    reloadPermissions();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        reloadPermissions();
      }
    });
    return () => sub.remove();
  }, [reloadPermissions]);

  const step = nextSetupStep({
    schedule,
    apps,
    onboarding,
    permissions,
    nativeAvailable,
    permissionsKnown: nativeAvailable ? permissionsKnown : true,
  });

  return {
    ready: step === null,
    step,
    permissions,
    nativeAvailable,
    reloadPermissions,
  };
}
