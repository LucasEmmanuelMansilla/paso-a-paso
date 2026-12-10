import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgentConsentContent } from './AgentConsentContent';
import { Footer, GhostButton, PrimaryButton } from './ui';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

/**
 * Términos de uso de los datos, al tocar «Enviar» en el chat sin haberlos
 * aceptado (permisos-en-contexto RF-04). Nada se envía antes de aceptar.
 * «Atrás» lo cierra y deja el mensaje escrito.
 */
export function AgentTermsModal({
  visible,
  onAccept,
  onDecline,
  onClose,
  onOpenPrivacy,
}: {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onClose: () => void;
  onOpenPrivacy: () => void;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (visible) {
      setChecked(false);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.sm,
          },
        ]}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator
        >
          <AgentConsentContent
            checked={checked}
            onToggle={() => setChecked(value => !value)}
            onOpenPrivacy={onOpenPrivacy}
          />
        </ScrollView>
        <Footer>
          <PrimaryButton
            label={t('agentConsent.accept')}
            disabled={!checked}
            onPress={onAccept}
          />
          <GhostButton label={t('agentConsent.decline')} onPress={onDecline} />
        </Footer>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(c => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
    paddingHorizontal: spacing.lg - 4,
    gap: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
}));
