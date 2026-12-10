import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { markPermissionsRequested } from '../application/analytics';
import { requestMotionPermission } from '../infrastructure/native/modules';

/** Qué aviso de Actividad física está abierto. */
export type MotionPermissionStep = 'explain' | 'blocked' | null;

/**
 * Flujo de Actividad física compartido por la configuración inicial y
 * Ajustes → Permisos: explicación previa, diálogo del sistema y, si Android
 * ya no muestra el diálogo, un aviso que lleva a los ajustes de la app.
 *
 * `onSettled` se llama tras el diálogo para releer el estado de permisos.
 */
export function useMotionPermission(onSettled: () => void) {
  const [step, setStep] = useState<MotionPermissionStep>(null);

  const explain = useCallback(() => setStep('explain'), []);
  const close = useCallback(() => setStep(null), []);

  const request = useCallback(async () => {
    setStep(null);
    // El diálogo pide Actividad física y, en Android 13+, notificaciones (RF-02).
    markPermissionsRequested('activity', 'notifications');
    const result = await requestMotionPermission().catch(() => null);
    onSettled();
    if (result === 'blocked') {
      setStep('blocked');
    }
  }, [onSettled]);

  const openAppSettings = useCallback(() => {
    setStep(null);
    Linking.openSettings().catch(() => undefined);
  }, []);

  return { step, explain, close, request, openAppSettings };
}
