import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Card, Muted, Screen, Title } from '../components/ui';
import { t } from '../i18n';
import { spacing } from '../theme';

export function TermsScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('terms.title')}</Title>
        <Card>
          <Muted>{t('terms.updated')}</Muted>
          <Muted>{t('terms.intro')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.serviceTitle')}</Title>
          <Muted>{t('terms.service')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.assistantTitle')}</Title>
          <Muted>{t('terms.assistant')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.lockTitle')}</Title>
          <Muted>{t('terms.lock')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.methodTitle')}</Title>
          <Muted>{t('terms.method')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.creditsTitle')}</Title>
          <Muted>{t('terms.credits')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.controlTitle')}</Title>
          <Muted>{t('terms.control')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.emergencyTitle')}</Title>
          <Muted>{t('terms.emergency')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.plusTitle')}</Title>
          <Muted>{t('terms.plus')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.notA11yTitle')}</Title>
          <Muted>{t('terms.notA11y')}</Muted>
        </Card>
        <Card>
          <Title style={styles.heading}>{t('terms.acceptTitle')}</Title>
          <Muted>{t('terms.accept')}</Muted>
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
