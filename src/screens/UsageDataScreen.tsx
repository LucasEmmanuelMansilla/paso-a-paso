import React from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AppText,
  Muted,
  RowGroup,
  Screen,
  SwitchRow,
  TextButton,
} from '../components/ui';
import { setAnalyticsEnabled } from '../application/analytics';
import { t } from '../i18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { makeStyles, spacing } from '../theme';

/**
 * Interruptor de la analítica de uso (analitica-uso RF-06): qué se mide, qué
 * nunca se mide y la opción de dejar de enviarlo.
 */
export function UsageDataScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const enabled = useAnalyticsStore(s => s.enabled);
  const styles = useStyles();

  return (
    <Screen safeTop={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <RowGroup>
          <SwitchRow
            title={t('usageData.use')}
            subtitle={enabled ? t('usageData.useOn') : t('usageData.useOff')}
            value={enabled}
            onValueChange={setAnalyticsEnabled}
          />
        </RowGroup>
        <View style={styles.section}>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('usageData.whatTitle')}
          </AppText>
          <Muted>{t('usageData.what')}</Muted>
        </View>
        <View style={styles.section}>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('usageData.neverTitle')}
          </AppText>
          <Muted>{t('usageData.never')}</Muted>
        </View>
        <TextButton
          label={t('usageData.privacyLink')}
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
