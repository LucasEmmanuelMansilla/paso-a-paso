import { Platform } from 'react-native';

function androidIdentity(): { brand: string; manufacturer: string } {
  if (Platform.OS !== 'android') {
    return { brand: '', manufacturer: '' };
  }
  const constants = Platform.constants as {
    Brand?: string;
    Manufacturer?: string;
  };
  return {
    brand: (constants.Brand ?? '').trim().toLowerCase(),
    manufacturer: (constants.Manufacturer ?? '').trim().toLowerCase(),
  };
}

export function isSamsungDevice(): boolean {
  const { brand, manufacturer } = androidIdentity();
  return brand === 'samsung' || manufacturer === 'samsung';
}
