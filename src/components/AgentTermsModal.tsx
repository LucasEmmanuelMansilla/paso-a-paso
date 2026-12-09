import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgentConsentContent } from './AgentConsentContent';
import { Footer, PrimaryButton, TextButton } from './ui';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

/**
 * Términos del asistente al llegar a «Hoy» (permisos-en-contexto RF-03).
 * Aceptar es opcional: «Ahora no» o volver atrás lo cierran sin aceptar.
 */
export function AgentTermsModal({
  visible,
  onAccept,
  onClose,
  onOpenPrivacy,
}: {
  visible: boolean;
  onAccept: () => void;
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
            label={t('agentConsent.acceptTerms')}
            disabled={!checked}
            onPress={onAccept}
          />
          <TextButton center label={t('common.later')} onPress={onClose} />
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
