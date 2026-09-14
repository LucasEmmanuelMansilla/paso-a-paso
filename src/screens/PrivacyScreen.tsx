import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Card, Muted, Screen, Title } from '../components/ui';
import { t } from '../i18n';
import { spacing } from '../theme';

export function PrivacyScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('privacy.title')}</Title>
        <Card>
          <Muted>{t('privacy.updated')}</Muted>
          <Muted>{t('privacy.intro')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.dataTitle')}</Title>
          <Muted>{t('privacy.data')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.a11yTitle')}</Title>
          <Muted>{t('privacy.a11y')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.usageTitle')}</Title>
          <Muted>{t('privacy.usage')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.overlayTitle')}</Title>
          <Muted>{t('privacy.overlay')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.healthTitle')}</Title>
          <Muted>{t('privacy.health')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.assistantTitle')}</Title>
          <Muted>{t('privacy.assistant')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.shareTitle')}</Title>
          <Muted>{t('privacy.share')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.billingTitle')}</Title>
          <Muted>{t('privacy.billing')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('privacy.retentionTitle')}</Title>
          <Muted>{t('privacy.retention')}</Muted>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 48,
  },
  heading: {
    fontSize: 18,
  },
});
