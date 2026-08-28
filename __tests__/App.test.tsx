/**
 * @format
 */

test('el dominio de créditos está cableado', () => {
  const { convertActivityDelta } = require('../src/domain/creditConversion');
  const { DEFAULT_SETTINGS } = require('../src/domain/defaults');
  const result = convertActivityDelta({
    deltaSteps: 100,
    deltaMeters: 0,
    deltaActiveMinutes: 0,
    rules: DEFAULT_SETTINGS.conversion,
  });
  expect(result.creditedMs).toBe(60_000);
});
