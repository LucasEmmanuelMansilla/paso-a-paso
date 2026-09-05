import { Platform } from 'react-native';
import { isSamsungDevice } from '../device';

describe('isSamsungDevice', () => {
  const originalOs = Platform.OS;
  const originalConstants = Platform.constants;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs });
    Object.defineProperty(Platform, 'constants', {
      configurable: true,
      value: originalConstants,
    });
  });

  it('detecta Samsung por marca o fabricante', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    Object.defineProperty(Platform, 'constants', {
      configurable: true,
      value: { ...originalConstants, Brand: 'samsung', Manufacturer: 'samsung' },
    });
    expect(isSamsungDevice()).toBe(true);
  });

  it('no marca otros Android', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    Object.defineProperty(Platform, 'constants', {
      configurable: true,
      value: { ...originalConstants, Brand: 'motorola', Manufacturer: 'motorola' },
    });
    expect(isSamsungDevice()).toBe(false);
  });

  it('es falso fuera de Android', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    expect(isSamsungDevice()).toBe(false);
  });
});
