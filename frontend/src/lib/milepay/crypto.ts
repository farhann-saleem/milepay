// Synchronous SHA256 (ported from the prototype's server.js) and the ledger hash.
// Sync on purpose: Web Crypto is async, and the hash chain is built inside reducers.
import type { LedgerEntry } from "./types";

let H: number[] = [];
let K: number[] = [];

function constants() {
  if (K.length) return;
  const maxWord = 2 ** 32;
  const composite: Record<number, number> = {};
  for (let c = 2, n = 0; n < 64; c++) {
    if (composite[c]) continue;
    for (let i = 0; i < 313; i += c) composite[i] = c;
    H[n] = (c ** 0.5 * maxWord) | 0;
    K[n++] = (c ** (1 / 3) * maxWord) | 0;
  }
  H = H.slice(0, 8);
}

/** SHA256 of a byte string (each char code < 256). Returns lowercase hex, or "" for wide chars. */
export function sha256(ascii: string): string {
  constants();
  const rr = (v: number, a: number) => (v >>> a) | (v << (32 - a));
  const maxWord = 2 ** 32;
  const bitLen = ascii.length * 8;
  const words: number[] = [];
  let input = ascii + "\x80";
  while ((input.length % 64) - 56) input += "\x00";
  for (let i = 0; i < input.length; i++) {
    const j = input.charCodeAt(i);
    if (j >> 8) return "";
    words[i >> 2] = (words[i >> 2] ?? 0) | (j << (((3 - i) % 4) * 8));
  }
  words[words.length] = (bitLen / maxWord) | 0;
  words[words.length] = bitLen;
  let hash = H.slice();
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const old = hash;
    hash = hash.slice(0, 8);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15] ?? 0;
      const w2 = w[i - 2] ?? 0;
      const a = hash[0]!;
      const e = hash[4]!;
      const wi = (w[i] =
        i < 16
          ? (w[i] ?? 0)
          : ((w[i - 16] ?? 0) +
              (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) +
              (w[i - 7] ?? 0) +
              (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) |
            0);
      const t1 = hash[7]! + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]!) ^ (~e & hash[6]!)) + K[i]! + wi;
      const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]!) ^ (a & hash[2]!) ^ (hash[1]! & hash[2]!));
      hash = [(t1 + t2) | 0, ...hash];
      hash[4] = (hash[4]! + t1) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i]! + old[i]!) | 0;
  }
  let out = "";
  for (let i = 0; i < 8; i++)
    for (let j = 3; j + 1; j--) {
      const b = (hash[i]! >> (j * 8)) & 255;
      out += (b < 16 ? "0" : "") + b.toString(16);
    }
  return out;
}

/** UTF-8 encode into a byte string, so sha256 accepts any text. */
export function utf8(s: string): string {
  return Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join("");
}

/** The hash of one ledger entry: sha256(prev | [id, milestone, event, actor, amount, data, at]). */
export function hashOf(e: Omit<LedgerEntry, "hash">): string {
  return sha256(utf8(e.prev + "|" + JSON.stringify([e.id, e.milestone, e.event, e.actor, e.amount, e.data, e.at])));
}
