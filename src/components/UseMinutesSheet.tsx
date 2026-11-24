import React, { useEffect, useRef, useState } from 'react';
import { availableUnlockMinutes } from '../application/startUnlock';
import { spendMinutes } from '../application/spendMinutes';
import { formatRemaining } from '../domain/format';
import { clampLockMinutes, defaultLockMinutes } from '../domain/lockCreditAction';
import type { BlockedApp } from '../domain/models';
import { t } from '../i18n';
import { useCreditsStore } from '../stores/creditsStore';
import { MinuteStepper } from './MinuteStepper';
import { minutesActionLabel } from './minutesCopy';
import { PrimaryButton, Sheet, SheetHead } from './ui';

/** Elegir cuántos minutos usar en una app. Al usarlos, la hoja se cierra. */
export function UseMinutesSheet({
  app,
  remainingMs,
  onClose,
}: {
  /** null mantiene la hoja cerrada. */
  app: BlockedApp | null;
  /** Tiempo que le queda a esa app si ya está libre. */
  remainingMs: number;
  onClose: () => void;
}) {
  const balanceMs = useCreditsStore(s => s.ledger.balanceMs);
  const available = availableUnlockMinutes(balanceMs);
  const [minutes, setMinutes] = useState(1);
  const [busy, setBusy] = useState(false);
  // Conserva la última app mientras la hoja se cierra.
  const lastApp = useRef<BlockedApp | null>(app);
  if (app) {
    lastApp.current = app;
  }
  const shown = lastApp.current;

  useEffect(() => {
    if (app) {
      setMinutes(
        defaultLockMinutes(
          availableUnlockMinutes(useCreditsStore.getState().ledger.balanceMs),
          app.sessionCostMinutes,
        ),
      );
    }
  }, [app]);

  useEffect(() => {
    setMinutes(value => clampLockMinutes(value, available));
  }, [available]);

  const adding = remainingMs > 0;

  const confirm = async () => {
    if (!app || busy) {
      return;
    }
    setBusy(true);
    try {
      await spendMinutes(app, minutes);
    } finally {
      setBusy(false);
      onClose();
    }
  };

  return (
    <Sheet visible={app != null} onClose={onClose} closeLabel={t('common.cancel')}>
      <SheetHead
        title={shown?.displayName ?? ''}
        body={
          adding
            ? t('minutes.leftAndHave', { time: formatRemaining(remainingMs), minutes: available })
            : t('minutes.have', { minutes: available })
        }
      />
      <MinuteStepper value={minutes} max={available} onChange={setMinutes} />
      <PrimaryButton
        label={minutesActionLabel(minutes, adding)}
        disabled={busy || available <= 0}
        onPress={() => {
          confirm().catch(() => undefined);
        }}
      />
    </Sheet>
  );
}
