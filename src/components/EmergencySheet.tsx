import React, { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { spendEmergency } from '../application/spendMinutes';
import { appsForPlan } from '../domain/featureGates';
import type { BlockedApp } from '../domain/models';
import { enabledByPriority } from '../domain/priorityAllocation';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { useAppsStore } from '../stores/appsStore';
import { makeStyles } from '../theme';
import { AppBadge } from './AppBadge';
import {
  GhostButton,
  ListRow,
  Muted,
  PrimaryButton,
  RowGroup,
  Sheet,
  SheetHead,
  TextButton,
} from './ui';

/** Elegir la app que se abre 15 minutos y confirmar que quedó libre. */
export function EmergencySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const apps = useAppsStore(s => s.apps);
  const entitlement = useEntitlement();
  const styles = useStyles();
  const [opened, setOpened] = useState<BlockedApp | null>(null);
  const [busy, setBusy] = useState(false);
  const blocked = enabledByPriority(appsForPlan(apps, entitlement.plus));

  useEffect(() => {
    if (visible) {
      setOpened(null);
    }
  }, [visible]);

  const open = async (app: BlockedApp) => {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const grantedMs = await spendEmergency(app);
      if (grantedMs > 0) {
        setOpened(app);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} closeLabel={t('common.cancel')}>
      {opened ? (
        <>
          <SheetHead title={t('emergency.done', { app: opened.displayName })} />
          <PrimaryButton label={t('common.done')} onPress={onClose} />
        </>
      ) : (
        <>
          <SheetHead title={t('settings.emergency')} body={t('emergency.body')} />
          {blocked.length > 0 ? (
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              <RowGroup>
                {blocked.map(app => (
                  <ListRow
                    key={app.id}
                    title={app.displayName}
                    leading={<AppBadge name={app.displayName} />}
                    trailing={
                      <TextButton
                        label={t('emergency.open')}
                        accessibilityLabel={t('emergency.openApp', { app: app.displayName })}
                        disabled={busy}
                        onPress={() => {
                          open(app).catch(() => undefined);
                        }}
                      />
                    }
                  />
                ))}
              </RowGroup>
            </ScrollView>
          ) : (
            <Muted>{t('emergency.empty')}</Muted>
          )}
          <GhostButton label={t('common.cancel')} onPress={onClose} />
        </>
      )}
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
}));
