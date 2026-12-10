import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Icon, Muted, TextButton, Title } from './ui';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';

/** Qué se envía, a quién y qué se guarda (RF-10, RF-08 del agente). */
const SECTIONS = [
  { key: 'data', items: ['data1'] },
  { key: 'keep', items: ['who1', 'keep1', 'keep2'] },
] as const;

/**
 * Términos de uso de los datos del asistente, con su casilla de aceptación.
 * Se muestran en el chat al enviar el primer mensaje (permisos-en-contexto
 * RF-04). No se mezclan con la explicación de accesibilidad.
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
