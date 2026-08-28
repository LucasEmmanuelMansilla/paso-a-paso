import { create } from 'zustand';
import { emptyLedger } from '../domain/defaults';
import { dayKeyFromWall } from '../domain/clock';
import type { CreditLedger } from '../domain/models';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

type CreditsState = {
  ledger: CreditLedger;
  setLedger: (ledger: CreditLedger) => void;
};

export const useCreditsStore = create<CreditsState>(set => ({
  ledger: loadJson(storageKeys.credits, emptyLedger(dayKeyFromWall(Date.now()))),
  setLedger: ledger => {
    persistJson(storageKeys.credits, ledger);
    set({ ledger });
  },
}));
