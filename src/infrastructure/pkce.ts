import { toBase64Url } from './base64url';
import { sha256 } from './sha256';

export type PkcePair = {
  verifier: string;
  challenge: string;
  method: 'S256';
};

export { toBase64Url };

type CryptoLike = {
  getRandomValues: (bytes: Uint8Array) => Uint8Array;
};

function randomBytes(size: number): Uint8Array {
  const bytes = new Uint8Array(size);
  const cryptoApi = (globalThis as { crypto?: CryptoLike }).crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error('Ha ocurrido un error inesperado. Por favor, intenta nuevamente.');
  }
  cryptoApi.getRandomValues(bytes);
  return bytes;
}

export function createPkcePair(): PkcePair {
  const verifier = toBase64Url(randomBytes(32));
  const challenge = toBase64Url(sha256(verifier));
  return { verifier, challenge, method: 'S256' };
}
