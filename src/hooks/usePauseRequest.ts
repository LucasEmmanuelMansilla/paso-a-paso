import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { track } from '../application/analytics';
import { requestPause } from '../application/pauseFlow';
import type { PauseOrigin } from '../domain/models';
import type { RootStackParamList } from '../navigation/RootNavigator';

/**
 * Pedido de pausa desde Inicio o Ajustes (RF-01). Abre el chat; los términos
 * de los datos se piden ahí al enviar (permisos-en-contexto RF-03, RF-04).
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
    track({ name: 'pause_requested', origin });
    try {
      const route = await requestPause();
      if (route === 'chat') {
        navigation.navigate('PauseChat', { origin });
      }
    } finally {
      setBusy(false);
    }
  };

  return { busy, request };
}
