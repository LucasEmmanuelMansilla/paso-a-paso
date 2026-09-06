import React, { useContext, useState } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { AppModal } from './ui';
import { t } from '../i18n';

export function UpgradePlanModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const navigation = useContext(NavigationContext);
  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={t('plus.upgradeTitle')}
      body={t('plus.upgradeBody')}
      actionLabel={t('plus.seePlans')}
      closeLabel={t('plus.upgradeClose')}
      onAction={() => {
        navigation?.navigate('Paywall' as never);
      }}
    />
  );
}

export function useUpgradePlanModal() {
  const [visible, setVisible] = useState(false);
  return {
    requestUpgrade: () => setVisible(true),
    modal: <UpgradePlanModal visible={visible} onClose={() => setVisible(false)} />,
  };
}
