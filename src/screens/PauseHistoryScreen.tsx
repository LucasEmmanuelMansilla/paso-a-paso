import React from 'react';
import { ScrollView } from 'react-native';
import { ListRow, Muted, RowGroup, Screen } from '../components/ui';
import { prunePauseHistory } from '../domain/pauseHistory';
import { t } from '../i18n';
import { appClock } from '../infrastructure/native/clock';
import { usePauseStore } from '../stores/pauseStore';
import { makeStyles, spacing } from '../theme';
import { pauseHistoryOutcome, pauseHistoryWhen } from './pauseHistoryCopy';

/** Historial local de pausas de los últimos 90 días (RF-16). Funciona sin conexión. */
export function PauseHistoryScreen() {
  const history = usePauseStore(s => s.history);
  const styles = useStyles();
  const entries = prunePauseHistory(history, appClock.wallMs());

  return (
    <Screen safeTop={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Muted>{t('pauseHistory.intro')}</Muted>
        {entries.length === 0 ? (
          <Muted>{t('pauseHistory.empty')}</Muted>
        ) : (
          <RowGroup>
            {entries.map(entry => (
              <ListRow
                key={`${entry.atWallMs}-${entry.outcome}`}
                title={pauseHistoryOutcome(entry)}
                subtitle={pauseHistoryWhen(entry.atWallMs)}
              />
            ))}
          </RowGroup>
        )}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
}));
