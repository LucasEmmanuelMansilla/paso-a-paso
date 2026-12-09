import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Icon, Muted, TextButton, Title } from './ui';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';

/** Qué se envía, a quién y qué se guarda (RF-10, RF-08 del agente). */
const SECTIONS = [
  { key: 'data', items: ['data1', 'data2', 'data3', 'data4'] },
  { key: 'who', items: ['who1'] },
  { key: 'keep', items: ['keep1', 'keep2', 'keep3', 'keep4'] },
] as const;

/**
 * Términos del asistente con su casilla de aceptación. Lo comparten la
 * pantalla previa a la conversación y el modal de «Hoy». No se mezcla con la
 * explicación de accesibilidad.
 */
export function AgentConsentContent({
  checked,
  onToggle,
  onOpenPrivacy,
}: {
  checked: boolean;
  onToggle: () => void;
  onOpenPrivacy: () => void;
}) {
  const { c } = useTheme();
  const styles = useStyles();
  return (
    <>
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
        onPress={onOpenPrivacy}
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={t('agentConsent.check')}
        onPress={onToggle}
        style={styles.checkRow}
      >
        <View
          style={[
            styles.box,
            checked ? { backgroundColor: c.ink, borderColor: c.ink } : null,
          ]}
        >
          {checked ? <Icon name="check" size={18} color={c.buttonInk} /> : null}
        </View>
        <AppText variant="body" style={styles.grow}>
          {t('agentConsent.check')}
        </AppText>
      </Pressable>
    </>
  );
}

const useStyles = makeStyles(c => ({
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
}));
