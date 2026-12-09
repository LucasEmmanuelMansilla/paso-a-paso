import { create } from 'zustand';
import {
  loadJson,
  persistJson,
  storageKeys,
} from '../infrastructure/persistence';

type ActivationState = {
  /** El usuario tocó «Activar» con permisos pendientes y aún no se encendió. */
  pending: boolean;
  setPending: (pending: boolean) => void;
};

/**
 * Intención de encender el bloqueo (permisos-en-contexto RF-06). Se persiste
 * para que sobreviva si el sistema cierra la app mientras el usuario está en
 * Ajustes concediendo permisos.
 */
export const useActivationStore = create<ActivationState>(set => ({
  pending: loadJson<boolean>(storageKeys.pendingActivation, false) === true,
  setPending: pending => {
    persistJson(storageKeys.pendingActivation, pending);
    set({ pending });
  },
}));
