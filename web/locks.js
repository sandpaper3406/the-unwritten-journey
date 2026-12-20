// Shared by the private compiler and recipient page. Only the current puzzle's
// sealed content and the material earned on this device are needed at runtime.
const utf8 = new TextEncoder();
export const normalize = value => value.normalize('NFKD').replace(/\p{Mark}/gu, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', utf8.encode(text));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
function encode(bytes) {
  return btoa(Array.from(new Uint8Array(bytes), b => String.fromCharCode(b)).join(''));
}
function decode(text) { return Uint8Array.from(atob(text), c => c.charCodeAt(0)); }
async function derive(passphrase, salt) {
  const material = await crypto.subtle.importKey('raw', utf8.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 160000, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(value, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(passphrase, salt);
  const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, utf8.encode(JSON.stringify(value)));
  return { s: encode(salt), i: encode(iv), d: encode(bytes) };
}
export async function unseal(packet, passphrase) {
  const key = await derive(passphrase, decode(packet.s));
  try {
    const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(packet.i) }, key, decode(packet.d));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    if (error.name === 'OperationError') return null;
    throw error;
  }
}
export const scanKey = (tag, previous = '') => 'leaf/' + tag + '/' + previous;
export const storageKey = 'unwritten-journey:journal:v1';
export const fresh = () => ({ history: [], page: 'cover', reveals: [], position: 0, complete: false });
