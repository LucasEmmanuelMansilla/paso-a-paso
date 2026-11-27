import { scheduleSummary } from '../components/scheduleSummary';
import type { Clock } from '../domain/clock';
import { appsForPlan, scheduleForPlan } from '../domain/featureGates';
import { previewNextUnlock } from '../domain/lockPolicy';
import type {
  BlockedApp,
  ConversionRules,
  CreditLedger,
  ScheduleConfig,
} from '../domain/models';
import { enabledByPriority } from '../domain/priorityAllocation';
import { availableUnlockMinutes } from '../application/startUnlock';
import { t } from '../i18n';
import type { PauseTurnContext } from '../infrastructure/agent/pauseAgentApi';

/**
 * Contexto que recibe el asistente (RF-10, D-11): saldo, pasos de hoy, pasos
 * para el próximo minuto, apps bloqueadas y horario. Solo estas claves; ni la
 * app en primer plano ni nada del servicio de accesibilidad (CA-12).
 */
export function buildPauseContext(params: {
  ledger: CreditLedger;
  stepsToday: number;
  apps: BlockedApp[];
  schedule: ScheduleConfig;
  rules: ConversionRules;
  plus: boolean;
  clock: Clock;
}): PauseTurnContext {
  const apps = enabledByPriority(appsForPlan(params.apps, params.plus));
  const preview = previewNextUnlock({
    apps,
    ledger: params.ledger,
    sessions: [],
    clock: params.clock,
    rules: params.rules,
  });
  const schedule = scheduleForPlan(params.schedule, params.plus);
  const summary = scheduleSummary(schedule);
  const scheduleText = schedule.enabled
    ? [summary.days, summary.hours].filter(Boolean).join(', ')
    : t('pauseChat.alwaysOn');
  return {
    balanceMinutes: availableUnlockMinutes(params.ledger.balanceMs),
    stepsToday: Math.max(0, Math.round(params.stepsToday)),
    stepsForNextMinutes: Math.max(0, Math.round(preview.stepsForNextMinute)),
    blockedApps: apps.map(app => app.displayName.slice(0, 80)).slice(0, 50),
    schedule: scheduleText.slice(0, 300),
  };
}
