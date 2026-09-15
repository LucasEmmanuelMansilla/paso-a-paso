const URL_TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const STD_TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const remaining = bytes.length - index;
    const a = bytes[index];
    const b = remaining > 1 ? bytes[index + 1] : 0;
    const c = remaining > 2 ? bytes[index + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    out += URL_TABLE[(n >> 18) & 63] + URL_TABLE[(n >> 12) & 63];
    if (remaining > 1) {
      out += URL_TABLE[(n >> 6) & 63];
    }
    if (remaining > 2) {
      out += URL_TABLE[n & 63];
    }
  }
  return out;
}

export function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const fill =
    normalized.length % 4 === 0
      ? normalized
      : normalized + '='.repeat(4 - (normalized.length % 4));
  const bytes: number[] = [];
  for (let index = 0; index < fill.length; index += 4) {
    const c0 = STD_TABLE.indexOf(fill[index]);
    const c1 = STD_TABLE.indexOf(fill[index + 1]);
    const c2 = fill[index + 2] === '=' ? 0 : STD_TABLE.indexOf(fill[index + 2]);
    const c3 = fill[index + 3] === '=' ? 0 : STD_TABLE.indexOf(fill[index + 3]);
    const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    bytes.push((n >> 16) & 255);
    if (fill[index + 2] !== '=') {
      bytes.push((n >> 8) & 255);
    }
    if (fill[index + 3] !== '=') {
      bytes.push(n & 255);
    }
  }
  return Uint8Array.from(bytes);
}

export function fromBase64UrlUtf8(value: string): string {
  return new TextDecoder().decode(fromBase64Url(value));
}
