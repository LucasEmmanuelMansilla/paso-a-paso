import { create } from 'zustand';
import type { AgentConsent } from '../domain/models';
import {
  loadJson,
  persistJson,
  storageKeys,
} from '../infrastructure/persistence';

const VALUES: readonly AgentConsent[] = ['unknown', 'accepted', 'declined'];

export function loadAgentConsent(): AgentConsent {
  const raw = loadJson<unknown>(storageKeys.agentConsent, 'unknown');
  return VALUES.includes(raw as AgentConsent)
    ? (raw as AgentConsent)
    : 'unknown';
}

type AgentConsentState = {
  consent: AgentConsent;
  setConsent: (consent: AgentConsent) => void;
};

/** Aceptación del envío de datos al asistente (RF-11, RF-12). */
export const useAgentConsentStore = create<AgentConsentState>(set => ({
  consent: loadAgentConsent(),
  setConsent: consent => {
    persistJson(storageKeys.agentConsent, consent);
    set({ consent });
  },
}));
