import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ListRow, Muted, RowGroup, Screen } from '../components/ui';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

export function LegalScreen() {
  const navigation = useNavigation();
  const styles = useStyles();
  return (
    <Screen safeTop={false} safeBottom>
      <View style={styles.content}>
        <Muted>{t('settings.legalBody')}</Muted>
        <RowGroup>
          <ListRow
            title={t('settings.openPrivacy')}
            chevron
            onPress={() => navigation.navigate('Privacy' as never)}
          />
          <ListRow
            title={t('settings.openTerms')}
            chevron
            onPress={() => navigation.navigate('Terms' as never)}
          />
        </RowGroup>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.md,
  },
}));
