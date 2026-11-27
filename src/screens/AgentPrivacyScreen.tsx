import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AppModal,
  AppText,
  GhostButton,
  Muted,
  RowGroup,
  Screen,
  SwitchRow,
  TextButton,
} from '../components/ui';
import { t } from '../i18n';
import { pauseAgentApi } from '../infrastructure/agent/pauseAgentApi';
import { getInstallationId } from '../infrastructure/installationId';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useAgentConsentStore } from '../stores/agentConsentStore';
import { makeStyles, spacing } from '../theme';

type DeleteState =
  | { kind: 'idle' }
  | { kind: 'deleting' }
  | { kind: 'done'; deleted: number }
  | { kind: 'failed' };

function deletedCopy(deleted: number): string {
  if (deleted === 0) {
    return t('agentPrivacy.deletedNone');
  }
  return deleted === 1
    ? t('agentPrivacy.deletedOne')
    : t('agentPrivacy.deletedMany', { count: deleted });
}

/**
 * Aceptar o retirar el envío de datos al asistente (RF-12) y borrar las
 * conversaciones guardadas en el servidor (RF-08).
 */
export function AgentPrivacyScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const consent = useAgentConsentStore(s => s.consent);
  const setConsent = useAgentConsentStore(s => s.setConsent);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [state, setState] = useState<DeleteState>({ kind: 'idle' });
  const styles = useStyles();
  const accepted = consent === 'accepted';

  const remove = async () => {
    setState({ kind: 'deleting' });
    try {
      const installationId = await getInstallationId();
      const deleted = await pauseAgentApi.deleteConversations(installationId);
      setState({ kind: 'done', deleted });
    } catch {
      setState({ kind: 'failed' });
    }
  };

  return (
    <Screen safeTop={false}>
      <AppModal
        visible={confirmVisible}
        onClose={() => setConfirmVisible(false)}
        onAction={() => {
          remove().catch(() => undefined);
        }}
        title={t('agentPrivacy.deleteConfirmTitle')}
        body={t('agentPrivacy.deleteConfirmBody')}
        actionLabel={t('agentPrivacy.deleteConfirm')}
        closeLabel={t('common.cancel')}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <RowGroup>
          <SwitchRow
            title={t('agentPrivacy.use')}
            subtitle={
              accepted ? t('agentPrivacy.useOn') : t('agentPrivacy.useOff')
            }
            value={accepted}
            onValueChange={value => setConsent(value ? 'accepted' : 'declined')}
          />
        </RowGroup>
        <View style={styles.section}>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('agentPrivacy.deleteTitle')}
          </AppText>
          <Muted>{t('agentPrivacy.deleteBody')}</Muted>
          <Muted>{t('agentPrivacy.deleteUninstall')}</Muted>
          <GhostButton
            label={
              state.kind === 'deleting'
                ? t('agentPrivacy.deleting')
                : t('agentPrivacy.delete')
            }
            disabled={state.kind === 'deleting'}
            onPress={() => setConfirmVisible(true)}
          />
          <View accessibilityLiveRegion="polite">
            {state.kind === 'done' ? (
              <Muted>{deletedCopy(state.deleted)}</Muted>
            ) : null}
            {state.kind === 'failed' ? (
              <AppText variant="body" tone="danger">
                {t('agentPrivacy.deleteFailed')}
              </AppText>
            ) : null}
          </View>
        </View>
        <TextButton
          label={t('agentPrivacy.privacyLink')}
          tone="accentText"
          onPress={() => navigation.navigate('Privacy')}
        />
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  section: {
    gap: spacing.sm,
  },
}));
