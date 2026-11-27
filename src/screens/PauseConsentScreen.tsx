import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { applyPauseExit } from '../application/pauseFlow';
import { ConfirmPauseSheet } from '../components/ConfirmPauseSheet';
import {
  AppText,
  GhostButton,
  Icon,
  Muted,
  PrimaryButton,
  Screen,
  TextButton,
  Title,
} from '../components/ui';
import { t } from '../i18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useAgentConsentStore } from '../stores/agentConsentStore';
import { makeStyles, radius, spacing, useTheme } from '../theme';

/** Qué se envía, a quién y qué se guarda (RF-10, RF-08). */
const SECTIONS = [
  { key: 'data', items: ['data1', 'data2', 'data3', 'data4'] },
  { key: 'who', items: ['who1'] },
  { key: 'keep', items: ['keep1', 'keep2', 'keep3', 'keep4'] },
] as const;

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
  const { c } = useTheme();
  const styles = useStyles();

  const accept = () => {
    setConsent('accepted');
    navigation.replace('PauseChat', { origin: params.origin });
  };

  const decline = () => {
    // El rechazo se recuerda; se cambia en Ajustes → Privacidad del asistente (RF-12).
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
        <Title>{t('agentConsent.title')}</Title>
        <Muted>{t('agentConsent.intro')}</Muted>
        <Muted>{t('agentConsent.intro2')}</Muted>
        {SECTIONS.map(section => (
          <View key={section.key} style={styles.section}>
            <AppText variant="subtitle" accessibilityRole="header">
              {t(`agentConsent.${section.key}Title`)}
            </AppText>
            {section.items.map(item => (
              <Muted key={item}>{t(`agentConsent.${item}`)}</Muted>
            ))}
          </View>
        ))}
        <TextButton
          label={t('agentConsent.privacyLink')}
          tone="accentText"
          onPress={() => navigation.navigate('Privacy')}
        />
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          accessibilityLabel={t('agentConsent.check')}
          onPress={() => setChecked(value => !value)}
          style={styles.checkRow}
        >
          <View
            style={[
              styles.box,
              checked ? { backgroundColor: c.ink, borderColor: c.ink } : null,
            ]}
          >
            {checked ? (
              <Icon name="check" size={18} color={c.buttonInk} />
            ) : null}
          </View>
          <AppText variant="body" style={styles.grow}>
            {t('agentConsent.check')}
          </AppText>
        </Pressable>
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

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  section: {
    gap: spacing.xxs,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
  },
  box: {
    width: 26,
    height: 26,
    borderRadius: radius.xs,
    borderWidth: 2,
    borderColor: c.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  actions: {
    gap: spacing.sm,
  },
}));
