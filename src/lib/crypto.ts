/**
 * Secret code generation and hashing. Codes are 6 characters with at least one
 * uppercase, one lowercase, one digit and one safe symbol. Confusable
 * characters (0/O/1/l/I) are excluded. Cryptographically secure randomness via
 * Web Crypto.
 */

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghjkmnpqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '#%*+-@';
const ALL = UPPER + LOWER + DIGITS + SYMBOLS;

export const CODE_LENGTH = 6;

function randomInt(max: number): number {
  // Rejection sampling on 32-bit crypto values for uniform distribution.
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let v = 0;
  do {
    crypto.getRandomValues(buf);
    v = buf[0];
  } while (v >= limit);
  return v % max;
}

function pick(chars: string): string {
  return chars.charAt(randomInt(chars.length));
}

export function generateCode(): string {
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SYMBOLS)];
  while (chars.length < CODE_LENGTH) chars.push(pick(ALL));
  // Fisher-Yates with crypto randomness.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function codeIsValid(code: string): boolean {
  return (
    code.length === CODE_LENGTH &&
    /[A-Z]/.test(code) &&
    /[a-z]/.test(code) &&
    /[0-9]/.test(code) &&
    /[#%*+@-]/.test(code) &&
    /^[A-Za-z0-9#%*+-]+$/.test(code)
  );
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function shortHash(hash: string): string {
  return hash.slice(0, 10) + '…';
}
