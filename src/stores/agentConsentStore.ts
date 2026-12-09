import { create } from 'zustand';
import type { AgentConsent } from '../domain/models';
import { initialAgentTermsOffer, type AgentTermsOffer } from '../domain/pauseFlow';
import type { OnboardingProgress } from '../domain/setupGate';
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

export function loadAgentTermsOffer(consent: AgentConsent): AgentTermsOffer {
  const raw = loadJson<unknown>(storageKeys.agentTermsOffer, null);
  if (raw === 'pending' || raw === 'done') {
    return raw;
  }
  const progress = loadJson<Partial<OnboardingProgress> | null>(
    storageKeys.onboarding,
    null,
  );
  return initialAgentTermsOffer(progress, consent);
}

type AgentConsentState = {
  consent: AgentConsent;
  /** Si el modal de términos aún debe aparecer en «Hoy» (permisos-en-contexto RF-03). */
  termsOffer: AgentTermsOffer;
  setConsent: (consent: AgentConsent) => void;
  setTermsOffer: (offer: AgentTermsOffer) => void;
};

const initialConsent = loadAgentConsent();

/** Aceptación del envío de datos al asistente (RF-11, RF-12). */
export const useAgentConsentStore = create<AgentConsentState>(set => ({
  consent: initialConsent,
  termsOffer: loadAgentTermsOffer(initialConsent),
  setConsent: consent => {
    persistJson(storageKeys.agentConsent, consent);
    set({ consent });
  },
  setTermsOffer: termsOffer => {
    persistJson(storageKeys.agentTermsOffer, termsOffer);
    set({ termsOffer });
  },
}));
