import React from 'react';
import { t } from '../i18n';
import { AppModal } from './ui';

/**
 * Confirmación única antes de pausar sin conversación: cuando la persona
 * rechazó el envío de datos al asistente (RF-12).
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
