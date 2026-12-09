import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { applyPauseExit } from '../application/pauseFlow';
import { ConfirmPauseSheet } from '../components/ConfirmPauseSheet';
import { AgentConsentContent } from '../components/AgentConsentContent';
import { GhostButton, PrimaryButton, Screen } from '../components/ui';
import { t } from '../i18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useAgentConsentStore } from '../stores/agentConsentStore';
import { makeStyles, spacing } from '../theme';

/**
 * Aceptación exclusiva del envío de datos al asistente, antes del primer
 * chat (RF-11). No se mezcla con el disclosure de accesibilidad.
 */
export function PauseConsentScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'PauseConsent'>>();
  const setConsent = useAgentConsentStore(s => s.setConsent);
  const [checked, setChecked] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const styles = useStyles();

  const accept = () => {
    setConsent('accepted');
    navigation.replace('PauseChat', { origin: params.origin });
  };

  const decline = () => {
    // Se guarda el rechazo; la próxima pausa vuelve a pedir los términos
    // (permisos-en-contexto RF-04).
    setConsent('declined');
    setConfirmVisible(true);
  };

  return (
    <Screen safeTop={false} safeBottom>
      <ConfirmPauseSheet
        visible={confirmVisible}
        onClose={() => {
          setConfirmVisible(false);
          navigation.goBack();
        }}
        onConfirm={() => {
          applyPauseExit('consent_declined').catch(() => undefined);
        }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <AgentConsentContent
          checked={checked}
          onToggle={() => setChecked(value => !value)}
          onOpenPrivacy={() => navigation.navigate('Privacy')}
        />
        <View style={styles.actions}>
          <PrimaryButton
            label={t('agentConsent.accept')}
            disabled={!checked}
            onPress={accept}
          />
          <GhostButton label={t('agentConsent.decline')} onPress={decline} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  actions: {
    gap: spacing.sm,
  },
}));
