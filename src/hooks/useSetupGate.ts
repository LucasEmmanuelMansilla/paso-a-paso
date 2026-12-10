import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { observePermissions } from '../application/analytics';
import { resumePendingActivation } from '../application/runtime';
import { nextSetupStep } from '../domain/setupGate';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { useAppsStore } from '../stores/appsStore';
import { useOnboardingStore } from '../stores/onboardingStore';
import { useScheduleStore } from '../stores/scheduleStore';

/**
 * Paso pendiente de la configuración. Además, al abrir la app y al volver a
 * ella relee los permisos para encender el bloqueo si el usuario lo pidió y ya
 * los concedió (permisos-en-contexto RF-06).
 */
export function useSetupGate() {
  const schedule = useScheduleStore(s => s.schedule);
  const apps = useAppsStore(s => s.apps);
  const onboarding = useOnboardingStore(s => s.progress);

  const resumeActivation = useCallback(() => {
    if (!nativeAppBlock) {
      return;
    }
    nativeAppBlock
      .getPermissionStatus()
      .then(status => {
        observePermissions(status);
        return resumePendingActivation(status);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    resumeActivation();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        resumeActivation();
      }
    });
    return () => sub.remove();
  }, [resumeActivation]);

  const step = nextSetupStep({ schedule, apps, onboarding });
  return { ready: step === null, step };
}
