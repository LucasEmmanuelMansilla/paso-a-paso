import { create } from 'zustand';
import { DEFAULT_SCHEDULE } from '../domain/defaults';
import type { BlockedApp } from '../domain/models';
import {
  EMPTY_ONBOARDING,
  hydrateOnboarding,
  type OnboardingProgress,
} from '../domain/setupGate';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

type OnboardingState = {
  progress: OnboardingProgress;
  confirmWelcome: () => void;
  confirmSchedule: () => void;
  confirmApps: () => void;
  confirmConversion: () => void;
  unconfirmWelcome: () => void;
  unconfirmSchedule: () => void;
  unconfirmApps: () => void;
  unconfirmConversion: () => void;
};

function persist(progress: OnboardingProgress): OnboardingProgress {
  persistJson(storageKeys.onboarding, progress);
  return progress;
}

export const useOnboardingStore = create<OnboardingState>(set => ({
  progress: hydrateOnboarding(
    loadJson<OnboardingProgress>(storageKeys.onboarding, EMPTY_ONBOARDING),
    loadJson(storageKeys.schedule, DEFAULT_SCHEDULE),
    loadJson(storageKeys.apps, [] as BlockedApp[]),
  ),
  confirmWelcome: () =>
    set(state => ({
      progress: persist({ ...state.progress, welcomeConfirmed: true }),
    })),
  confirmSchedule: () =>
    set(state => ({
      progress: persist({ ...state.progress, scheduleConfirmed: true }),
    })),
  confirmApps: () =>
    set(state => ({
      progress: persist({ ...state.progress, appsConfirmed: true }),
    })),
  confirmConversion: () =>
    set(state => ({
      progress: persist({ ...state.progress, conversionConfirmed: true }),
    })),
  unconfirmWelcome: () =>
    set(state => ({
      progress: persist({ ...state.progress, welcomeConfirmed: false }),
    })),
  unconfirmSchedule: () =>
    set(state => ({
      progress: persist({ ...state.progress, scheduleConfirmed: false }),
    })),
  unconfirmApps: () =>
    set(state => ({
      progress: persist({ ...state.progress, appsConfirmed: false }),
    })),
  unconfirmConversion: () =>
    set(state => ({
      progress: persist({ ...state.progress, conversionConfirmed: false }),
    })),
}));
