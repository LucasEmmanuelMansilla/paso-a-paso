import React, { useContext, useState } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { AppModal } from './ui';
import { t } from '../i18n';

/** Función de Plus que se tocó. Decide la frase del aviso. */
export type PlusFeature = 'apps' | 'schedule' | 'minutes' | 'numbers' | 'additive' | 'week';

export function useUpgradePlanModal() {
  const navigation = useContext(NavigationContext);
  const [visible, setVisible] = useState(false);
  const [feature, setFeature] = useState<PlusFeature>('apps');
  return {
    requestUpgrade: (next: PlusFeature) => {
      setFeature(next);
      setVisible(true);
    },
    modal: (
      <AppModal
        visible={visible}
        onClose={() => setVisible(false)}
        title={t('plus.upgradeTitle')}
        body={t(`plus.upgradeBody.${feature}`)}
        actionLabel={t('plus.seePlans')}
        closeLabel={t('common.later')}
        onAction={() => {
          navigation?.navigate('Paywall' as never);
        }}
      />
    ),
  };
}
