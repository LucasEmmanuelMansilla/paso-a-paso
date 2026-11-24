import React, { useRef } from 'react';
import { View } from 'react-native';
import { pushNativePolicy } from '../application/runtime';
import { canCustomizeSessionCost } from '../domain/featureGates';
import type { BlockedApp } from '../domain/models';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { useAppsStore } from '../stores/appsStore';
import { makeStyles, spacing } from '../theme';
import { MinuteStepper } from './MinuteStepper';
import { AppText, ListRow, PlusTag, RowGroup, Sheet, SheetHead } from './ui';

/** Detalle de una app bloqueada: los minutos que se proponen al usarla y quitarla. */
export function AppDetailSheet({
  app,
  onClose,
  onUpgrade,
}: {
  /** null mantiene la hoja cerrada. */
  app: BlockedApp | null;
  onClose: () => void;
  onUpgrade: () => void;
}) {
  const styles = useStyles();
  const upsert = useAppsStore(s => s.upsert);
  const remove = useAppsStore(s => s.remove);
  const entitlement = useEntitlement();
  // Conserva la última app mientras la hoja se cierra.
  const lastApp = useRef<BlockedApp | null>(app);
  if (app) {
    lastApp.current = app;
  }
  const shown = lastApp.current;

  return (
    <Sheet visible={app != null} onClose={onClose} closeLabel={t('common.cancel')}>
      <SheetHead title={shown?.displayName ?? ''} />
      {shown ? (
        <RowGroup>
          {canCustomizeSessionCost(entitlement.plus) ? (
            <View style={styles.minutes}>
              <AppText variant="subtitle">{t('block.minutesPerUse')}</AppText>
              <MinuteStepper
                value={shown.sessionCostMinutes}
                onChange={sessionCostMinutes => {
                  upsert({ ...shown, sessionCostMinutes });
                  pushNativePolicy().catch(() => undefined);
                }}
              />
            </View>
          ) : (
            <ListRow
              title={t('block.minutesPerUse')}
              value={`${shown.sessionCostMinutes} ${t('minutes.unitShort')}`}
              trailing={<PlusTag />}
              onPress={onUpgrade}
            />
          )}
          <ListRow
            title={t('block.remove')}
            tone="danger"
            onPress={() => {
              remove(shown.id);
              pushNativePolicy().catch(() => undefined);
              onClose();
            }}
          />
        </RowGroup>
      ) : null}
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  minutes: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
}));
