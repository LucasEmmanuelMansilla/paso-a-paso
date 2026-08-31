import { DEFAULT_SETTINGS } from '../../domain/defaults';
import {
  commitConversionDraft,
  conversionDraftFromSettings,
  conversionDraftIsDirty,
  conversionDraftIsValid,
} from '../conversionDraft';

const saved = {
  ...DEFAULT_SETTINGS,
  dailyStepGoal: 6000,
  conversion: {
    ...DEFAULT_SETTINGS.conversion,
    stepsPerCreditMinute: 100,
    metersPerCreditMinute: 80,
  },
};

describe('conversionDraft', () => {
  it('no marca sucio el borrador igual a lo guardado', () => {
    expect(conversionDraftIsDirty(conversionDraftFromSettings(saved), saved)).toBe(
      false,
    );
  });

  it('detecta cambios de pasos, metros u objetivo sin persistirlos', () => {
    expect(
      conversionDraftIsDirty(
        { stepsText: '150', metersText: '80', goalText: '6000' },
        saved,
      ),
    ).toBe(true);
    expect(
      conversionDraftIsDirty(
        { stepsText: '100', metersText: '90', goalText: '6000' },
        saved,
      ),
    ).toBe(true);
    expect(
      conversionDraftIsDirty(
        { stepsText: '100', metersText: '80', goalText: '8000' },
        saved,
      ),
    ).toBe(true);
  });

  it('rechaza campos vacíos o no positivos', () => {
    expect(
      conversionDraftIsValid({ stepsText: '', metersText: '80', goalText: '6000' }),
    ).toBe(false);
    expect(
      conversionDraftIsValid({ stepsText: '0', metersText: '80', goalText: '6000' }),
    ).toBe(false);
    expect(
      conversionDraftIsValid({
        stepsText: '100',
        metersText: '80',
        goalText: '6000',
      }),
    ).toBe(true);
  });

  it('no confirma si no hay cambios o el borrador es inválido', () => {
    expect(commitConversionDraft(conversionDraftFromSettings(saved), saved)).toBe(
      null,
    );
    expect(
      commitConversionDraft(
        { stepsText: '', metersText: '80', goalText: '6000' },
        saved,
      ),
    ).toBe(null);
  });

  it('aplica los valores del borrador solo al confirmar', () => {
    const next = commitConversionDraft(
      { stepsText: '150', metersText: '90', goalText: '8000' },
      saved,
    );

    expect(next).toMatchObject({
      dailyStepGoal: 8000,
      conversion: {
        stepsPerCreditMinute: 150,
        metersPerCreditMinute: 90,
      },
    });
    expect(saved.conversion.stepsPerCreditMinute).toBe(100);
    expect(saved.dailyStepGoal).toBe(6000);
  });
});
