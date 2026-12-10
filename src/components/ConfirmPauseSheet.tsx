import React from 'react';
import { t } from '../i18n';
import { AppModal } from './ui';

/**
 * Confirmación antes de pausar sin conversación: cuando la persona no acepta
 * los términos de los datos al enviar en el chat (permisos-en-contexto RF-04).
 */
export function ConfirmPauseSheet({
  visible,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      onAction={onConfirm}
      title={t('agentConsent.declinedTitle')}
      body={t('agentConsent.declinedBody')}
      actionLabel={t('agentConsent.declinedConfirm')}
      closeLabel={t('common.cancel')}
    />
  );
}
