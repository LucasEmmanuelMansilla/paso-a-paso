import React from 'react';
import { View } from 'react-native';
import { t } from '../i18n';
import { makeStyles, useTheme } from '../theme';
import { Icon, ListRow, TextButton } from './ui';

/** Un permiso en una línea: qué es, para qué sirve y si falta activarlo. */
export function PermissionRow({
  title,
  body,
  granted,
  onPress,
}: {
  title: string;
  body: string;
  granted: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <ListRow
      title={title}
      subtitle={body}
      trailing={
        granted ? (
          <View
            style={styles.mark}
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('permissions.granted')}>
            <Icon name="check" size={16} color={c.bg} strokeWidth={2.4} />
          </View>
        ) : (
          <TextButton
            label={t('common.activate')}
            accessibilityLabel={t('permissions.activate', { name: title })}
            onPress={onPress}
          />
        )
      }
    />
  );
}

const useStyles = makeStyles(c => ({
  mark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
