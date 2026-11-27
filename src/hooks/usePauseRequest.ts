import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { applyPauseExit, requestPause } from '../application/pauseFlow';
import type { PauseOrigin } from '../domain/models';
import type { RootStackParamList } from '../navigation/RootNavigator';

/**
 * Pedido de pausa desde Inicio o Ajustes (RF-01). Según la ruta abre el chat,
 * la pantalla de aceptación o la confirmación de quien rechazó el envío.
 */
export function usePauseRequest() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [busy, setBusy] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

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
      } else if (route === 'confirm') {
        setConfirmVisible(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const confirmDeclined = () => applyPauseExit('consent_declined');

  return {
    busy,
    request,
    confirmVisible,
    closeConfirm: () => setConfirmVisible(false),
    confirmDeclined,
  };
}
