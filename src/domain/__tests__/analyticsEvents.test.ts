import {
  ANALYTICS_EVENTS,
  PENDING_MILESTONES_LIMIT,
  enqueueMilestone,
  revokedPermissionMilestones,
  screenNameForRoute,
  setupScreenName,
  setupTransitionMilestones,
  toAnalyticsPayload,
  toPermissionSnapshot,
  type AnalyticsMilestone,
  type PermissionSnapshot,
} from '../analyticsEvents';

const SNAKE_CASE = /^[a-z][a-z0-9_]*$/;

const allGranted: PermissionSnapshot = {
  activity: true,
  accessibility: true,
  overlay: true,
  notifications: true,
  exact_alarms: true,
};

describe('catálogo de la analítica', () => {
  it('cada evento y parámetro cumple los límites de nombres de Firebase', () => {
    for (const [name, params] of Object.entries(ANALYTICS_EVENTS)) {
      expect(name).toMatch(SNAKE_CASE);
      expect(name.length).toBeLessThanOrEqual(40);
      for (const [param, values] of Object.entries(params)) {
        expect(param).toMatch(SNAKE_CASE);
        expect(param.length).toBeLessThanOrEqual(40);
        expect(values.length).toBeGreaterThan(0);
      }
    }
  });

  it('solo admite valores enumerados cortos, nunca texto libre ni cantidades', () => {
    for (const params of Object.values(ANALYTICS_EVENTS)) {
      for (const values of Object.values(params) as readonly string[][]) {
        for (const value of values) {
          expect(value).toMatch(SNAKE_CASE);
          expect(value.length).toBeLessThanOrEqual(40);
        }
      }
    }
  });

  it('ningún parámetro se llama como un dato prohibido (RF-04)', () => {
    const forbidden =
      /package|app_name|steps|minutes_count|message|text|id$|user/;
    for (const params of Object.values(ANALYTICS_EVENTS)) {
      for (const param of Object.keys(params)) {
        expect(param).not.toMatch(forbidden);
      }
    }
  });
});

describe('qué se envía de cada hito', () => {
  it('envía el nombre y los parámetros enumerados', () => {
    expect(
      toAnalyticsPayload({ name: 'minutes_redeemed', origin: 'lock' }),
    ).toEqual({ name: 'minutes_redeemed', params: { origin: 'lock' } });
    expect(toAnalyticsPayload({ name: 'setup_complete' })).toEqual({
      name: 'setup_complete',
      params: {},
    });
  });

  it('quita los campos que no están en el catálogo, como el nombre del paquete', () => {
    const payload = toAnalyticsPayload({
      name: 'minutes_redeemed',
      origin: 'home',
      packageName: 'com.instagram.android',
      minutes: 15,
    });
    expect(payload).toEqual({
      name: 'minutes_redeemed',
      params: { origin: 'home' },
    });
    expect(JSON.stringify(payload)).not.toContain('instagram');
  });

  it('descarta el hito si un valor no está enumerado o falta', () => {
    expect(
      toAnalyticsPayload({
        name: 'minutes_redeemed',
        origin: 'com.instagram.android',
      }),
    ).toBeNull();
    expect(
      toAnalyticsPayload({ name: 'pause_outcome', outcome: 12 }),
    ).toBeNull();
    expect(toAnalyticsPayload({ name: 'pause_requested' })).toBeNull();
  });

  it('descarta nombres desconocidos o datos que no son un hito', () => {
    expect(toAnalyticsPayload({ name: 'blocked_app_opened' })).toBeNull();
    expect(toAnalyticsPayload({ name: 'toString' })).toBeNull();
    expect(toAnalyticsPayload(null)).toBeNull();
    expect(toAnalyticsPayload('setup_start')).toBeNull();
  });
});

describe('nombres de pantalla', () => {
  it('traduce cada ruta a un nombre fijo', () => {
    expect(screenNameForRoute('Hoy')).toBe('home');
    expect(screenNameForRoute('Ajustes')).toBe('settings');
    expect(screenNameForRoute('PauseChat')).toBe('pause_chat');
    expect(screenNameForRoute('UsageData')).toBe('usage_data');
  });

  it('no registra rutas desconocidas', () => {
    expect(screenNameForRoute('LockOverlay')).toBeNull();
    expect(screenNameForRoute('constructor')).toBeNull();
    expect(screenNameForRoute(undefined)).toBeNull();
  });

  it('da nombre a los pasos de la configuración', () => {
    expect(setupScreenName('welcome')).toBe('setup_welcome');
    expect(setupScreenName('conversion')).toBe('setup_conversion');
  });
});

describe('hitos de la configuración', () => {
  it('el primer render no genera nada, aunque la configuración ya esté terminada', () => {
    expect(setupTransitionMilestones(undefined, null)).toEqual([]);
    expect(setupTransitionMilestones(undefined, 'welcome')).toEqual([]);
  });

  it('al salir de la bienvenida empieza la configuración', () => {
    expect(setupTransitionMilestones('welcome', 'apps')).toEqual([
      { name: 'setup_start' },
    ]);
  });

  it('cada avance marca el paso terminado', () => {
    expect(setupTransitionMilestones('apps', 'schedule')).toEqual([
      { name: 'setup_step_complete', step: 'apps' },
    ]);
    expect(setupTransitionMilestones('schedule', 'conversion')).toEqual([
      { name: 'setup_step_complete', step: 'schedule' },
    ]);
  });

  it('al terminar marca el último paso y la configuración completa', () => {
    expect(setupTransitionMilestones('conversion', null)).toEqual([
      { name: 'setup_step_complete', step: 'conversion' },
      { name: 'setup_complete' },
    ]);
  });

  it('volver atrás o quedarse en el mismo paso no genera nada', () => {
    expect(setupTransitionMilestones('schedule', 'apps')).toEqual([]);
    expect(setupTransitionMilestones('apps', 'apps')).toEqual([]);
    expect(setupTransitionMilestones(null, 'apps')).toEqual([]);
  });

  it('cada hito generado pasa la validación del catálogo', () => {
    const all = setupTransitionMilestones('welcome', null);
    expect(all).toHaveLength(5);
    for (const milestone of all) {
      expect(toAnalyticsPayload(milestone)).not.toBeNull();
    }
  });
});

describe('permisos revocados', () => {
  it('traduce el estado de los permisos sin incluir los que no se miden', () => {
    expect(
      toPermissionSnapshot({
        activityRecognition: true,
        accessibility: false,
        overlay: true,
        notifications: false,
        exactAlarms: true,
      }),
    ).toEqual({
      activity: true,
      accessibility: false,
      overlay: true,
      notifications: false,
      exact_alarms: true,
    });
  });

  it('sin una lectura anterior no registra nada', () => {
    expect(
      revokedPermissionMilestones(null, { ...allGranted, overlay: false }),
    ).toEqual([]);
  });

  it('registra solo los permisos que pasaron de concedidos a quitados', () => {
    expect(
      revokedPermissionMilestones(
        { ...allGranted, notifications: false },
        {
          ...allGranted,
          accessibility: false,
          overlay: false,
          notifications: false,
        },
      ),
    ).toEqual([
      { name: 'permission_revoked', permission: 'accessibility' },
      { name: 'permission_revoked', permission: 'overlay' },
    ]);
  });

  it('conceder un permiso no cuenta como revocado', () => {
    expect(
      revokedPermissionMilestones(
        { ...allGranted, overlay: false },
        allGranted,
      ),
    ).toEqual([]);
  });
});

describe('cola de hitos de la pantalla de bloqueo', () => {
  const redeem: AnalyticsMilestone = {
    name: 'minutes_redeemed',
    origin: 'lock',
  };

  it('agrega al final sin modificar la cola original', () => {
    const queue: AnalyticsMilestone[] = [{ name: 'block_enabled' }];
    expect(enqueueMilestone(queue, redeem)).toEqual([
      { name: 'block_enabled' },
      redeem,
    ]);
    expect(queue).toEqual([{ name: 'block_enabled' }]);
  });

  it('al llenarse pierde los más viejos', () => {
    const queue = Array.from({ length: PENDING_MILESTONES_LIMIT }, () => ({
      name: 'block_enabled' as const,
    }));
    const next = enqueueMilestone(queue, redeem);
    expect(next).toHaveLength(PENDING_MILESTONES_LIMIT);
    expect(next[next.length - 1]).toEqual(redeem);
  });
});
