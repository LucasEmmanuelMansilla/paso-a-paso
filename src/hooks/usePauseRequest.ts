import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { requestPause } from '../application/pauseFlow';
import type { PauseOrigin } from '../domain/models';
import type { RootStackParamList } from '../navigation/RootNavigator';

/**
 * Pedido de pausa desde Inicio o Ajustes (RF-01). Según la ruta abre el chat
 * o, si los términos no están aceptados, la pantalla de aceptación.
 */
export function usePauseRequest() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [busy, setBusy] = useState(false);

  const request = async (origin: PauseOrigin) => {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const route = await requestPause();
      if (route === 'chat') {
        navigation.navigate('PauseChat', { origin });
      } else if (route === 'consent') {
        navigation.navigate('PauseConsent', { origin });
      }
    } finally {
      setBusy(false);
    }
  };

  return { busy, request };
}
