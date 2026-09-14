import { sha256, toHex } from '../sha256';
import { createPkcePair, toBase64Url } from '../pkce';

describe('sha256', () => {
  it('coincide con los vectores conocidos', () => {
    expect(toHex(sha256(''))).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(toHex(sha256('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('pkce', () => {
  it('genera un desafío S256 con el formato RFC 7636', () => {
    const pair = createPkcePair();
    expect(pair.method).toBe('S256');
    expect(pair.verifier).toMatch(/^[A-Za-z0-9\-_]{43}$/);
    expect(pair.challenge).toBe(toBase64Url(sha256(pair.verifier)));
  });

  it('reproduce el vector de PKCE del RFC 7636', () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    expect(toBase64Url(sha256(verifier))).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });
});
