import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { observePermissions } from '../application/analytics';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { nativeAppBlock } from '../infrastructure/native/modules';

/** Permisos actuales. Se vuelven a leer al mostrar la pantalla y al regresar a la app. */
export function usePermissionStatus() {
  const [status, setStatus] = useState<PermissionStatus | null>(null);

  const reload = useCallback(() => {
    nativeAppBlock
      ?.getPermissionStatus()
      .then(next => {
        observePermissions(next);
        setStatus(next);
      })
      .catch(() => undefined);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
      const sub = AppState.addEventListener('change', state => {
        if (state === 'active') {
          reload();
        }
      });
      return () => sub.remove();
    }, [reload]),
  );

  return { status, reload };
}
