import { MutableClock } from '../clock';
import { resolveEntitlement, ensureTrialStart } from '../entitlements';
import { DAY_MS, PRODUCT_YEARLY, TRIAL_DURATION_MS } from '../plans';

const start = 1_700_000_000_000;

describe('resolveEntitlement', () => {
  it('da 14 días de Plus al empezar el trial', () => {
    const entitlement = resolveEntitlement({
      nowWallMs: start,
      trialStartedAtWallMs: start,
      plusActive: false,
      productId: null,
      gatesApply: true,
    });
    expect(entitlement).toMatchObject({
      plus: true,
      source: 'trial',
      trialDaysLeft: 14,
    });
  });

  it('el último día del trial sigue siendo Plus', () => {
    const entitlement = resolveEntitlement({
      nowWallMs: start + TRIAL_DURATION_MS - 1,
      trialStartedAtWallMs: start,
      plusActive: false,
      productId: null,
      gatesApply: true,
    });
    expect(entitlement.plus).toBe(true);
    expect(entitlement.source).toBe('trial');
    expect(entitlement.trialDaysLeft).toBe(1);
  });

  it('al vencer el trial pasa a free', () => {
    const entitlement = resolveEntitlement({
      nowWallMs: start + TRIAL_DURATION_MS,
      trialStartedAtWallMs: start,
      plusActive: false,
      productId: null,
      gatesApply: true,
    });
    expect(entitlement).toMatchObject({
      plus: false,
      source: 'free',
      trialDaysLeft: 0,
    });
  });

  it('una compra activa gana al trial', () => {
    const entitlement = resolveEntitlement({
      nowWallMs: start + DAY_MS,
      trialStartedAtWallMs: start,
      plusActive: true,
      productId: PRODUCT_YEARLY,
      gatesApply: true,
    });
    expect(entitlement).toMatchObject({
      plus: true,
      source: 'plus',
      productId: PRODUCT_YEARLY,
    });
  });

  it('fuera de Android no aplica límites', () => {
    const entitlement = resolveEntitlement({
      nowWallMs: start + TRIAL_DURATION_MS * 2,
      trialStartedAtWallMs: start,
      plusActive: false,
      productId: null,
      gatesApply: false,
    });
    expect(entitlement).toMatchObject({
      plus: true,
      source: 'unmanaged',
    });
  });
});

describe('ensureTrialStart', () => {
  it('conserva un inicio ya persistido', () => {
    expect(ensureTrialStart(start, start + DAY_MS)).toBe(start);
  });

  it('ancla el trial a ahora si no había marca', () => {
    const clock = new MutableClock(start, 0);
    expect(ensureTrialStart(null, clock.wallMs())).toBe(start);
  });
});
