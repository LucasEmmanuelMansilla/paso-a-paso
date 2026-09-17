import { enableSystem, pauseSystemTemporarily } from '../runtime';
import { applyDisableInterventionOutcome } from '../applyDisableIntervention';

jest.mock('../runtime', () => ({
  enableSystem: jest.fn(async () => null),
  pauseSystemTemporarily: jest.fn(async () => undefined),
}));

const mockedEnable = enableSystem as jest.MockedFunction<typeof enableSystem>;
const mockedPause = pauseSystemTemporarily as jest.MockedFunction<
  typeof pauseSystemTemporarily
>;

describe('applyDisableInterventionOutcome', () => {
  beforeEach(() => {
    mockedEnable.mockClear();
    mockedPause.mockClear();
  });

  it('no hace nada si el usuario vuelve atrás', async () => {
    await applyDisableInterventionOutcome('dismissed');
    expect(mockedEnable).not.toHaveBeenCalled();
    expect(mockedPause).not.toHaveBeenCalled();
  });

  it('pausa los minutos elegidos en vez de apagar el sistema', async () => {
    await applyDisableInterventionOutcome('paused_temporarily', 20);
    expect(mockedPause).toHaveBeenCalledWith(20 * 60_000);
    expect(mockedEnable).not.toHaveBeenCalled();
  });

  it('desactiva el sistema si confirma o salta', async () => {
    await applyDisableInterventionOutcome('skipped');
    await applyDisableInterventionOutcome('disabled_anyway');
    expect(mockedEnable).toHaveBeenCalledWith(false);
    expect(mockedEnable).toHaveBeenCalledTimes(2);
  });
});
