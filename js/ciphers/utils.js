(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.CryptoUtils = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const PLAYFAIR_ALPHABET = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'; // J merged into I

  /**
   * Euclidean modulo that always returns a non-negative remainder in [0, m - 1].
   */
  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  /**
   * BigInt Euclidean modulo.
   */
  function modBig(n, m) {
    return ((n % m) + m) % m;
  }

  /**
   * Greatest common divisor using Euclidean algorithm.
   */
  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x;
  }

  /**
   * Extended Euclidean algorithm: returns { gcd, x, y } such that a*x + b*y = gcd.
   */
  function egcd(a, b) {
    if (b === 0) {
      return { gcd: Math.abs(a), x: a >= 0 ? 1 : -1, y: 0 };
    }
    let oldR = a;
    let r = b;
    let oldS = 1;
    let s = 0;
    let oldT = 0;
    let t = 1;

    while (r !== 0) {
      const q = Math.trunc(oldR / r);
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
      [oldT, t] = [t, oldT - q * t];
    }

    if (oldR < 0) {
      return { gcd: -oldR, x: -oldS, y: -oldT };
    }
    return { gcd: oldR, x: oldS, y: oldT };
  }

  /**
   * Computes modular multiplicative inverse of a modulo m, or null if none exists.
   */
  function modInverse(a, m) {
    const aNorm = mod(a, m);
    const { gcd: g, x } = egcd(aNorm, m);
    if (g !== 1) return null;
    return mod(x, m);
  }

  /**
   * Strips all non-alphabetic characters (digits, spaces, punctuation, symbols)
   * and converts remaining letters to uppercase A-Z.
   */
  function sanitizeAlpha(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/[^a-zA-Z]/g, '').toUpperCase();
  }

  function charToNum(ch) {
    return ch.charCodeAt(0) - 65;
  }

  function numToChar(n) {
    return String.fromCharCode(mod(n, 26) + 65);
  }

  /**
   * Encodes UTF-8 string into Uint8Array.
   */
  function textToUtf8Bytes(text) {
    return new TextEncoder().encode(text);
  }

  /**
   * Decodes Uint8Array as UTF-8 string (lossy replacement if invalid UTF-8 sequences exist).
   */
  function utf8BytesToText(bytes) {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }

  /**
   * Lossless 1-to-1 byte <-> char mapping using Latin-1 (U+0000..U+00FF).
   */
  function bytesToLatin1(bytes) {
    const chunkSize = 0x8000;
    const parts = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return parts.join('');
  }

  function latin1ToBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      out[i] = str.charCodeAt(i) & 0xff;
    }
    return out;
  }

  /**
   * Converts Uint8Array to Base64 safely for arbitrarily large buffers.
   */
  function bytesToBase64(bytes) {
    const binary = bytesToLatin1(bytes);
    if (typeof btoa === 'function') {
      return btoa(binary);
    }
    return Buffer.from(bytes).toString('base64');
  }

  function base64ToBytes(b64) {
    const clean = b64.replace(/\s+/g, '');
    if (clean.length === 0) return new Uint8Array(0);
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 !== 0) {
      throw new Error('Format Base64 tidak valid.');
    }
    if (typeof atob === 'function') {
      const binary = atob(clean);
      return latin1ToBytes(binary);
    }
    return new Uint8Array(Buffer.from(clean, 'base64'));
  }

  function bytesToHex(bytes, separator = ' ') {
    const parts = new Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      parts[i] = bytes[i].toString(16).padStart(2, '0');
    }
    return parts.join(separator);
  }

  function hexToBytes(hexStr) {
    const clean = hexStr.replace(/[^0-9a-fA-F]/g, '');
    if (clean.length === 0) return new Uint8Array(0);
    if (clean.length % 2 !== 0) {
      throw new Error('Panjang string Hex harus genap (kelipatan 2 karakter).');
    }
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < clean.length; i += 2) {
      out[i / 2] = parseInt(clean.slice(i, i + 2), 16);
    }
    return out;
  }

  /**
   * Formats bytes into an offset + hex + ASCII dump (inspired by hex inspection tools).
   */
  function formatHexDump(bytes, maxRows = 128) {
    const lines = [];
    const totalRows = Math.ceil(bytes.length / 16);
    const limitRows = Math.min(totalRows, maxRows);

    for (let r = 0; r < limitRows; r++) {
      const offset = r * 16;
      const offsetHex = offset.toString(16).padStart(8, '0');
      const hexParts = [];
      let asciiPart = '';

      for (let c = 0; c < 16; c++) {
        const idx = offset + c;
        if (idx < bytes.length) {
          const b = bytes[idx];
          hexParts.push(b.toString(16).padStart(2, '0'));
          asciiPart += b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.';
        } else {
          hexParts.push('  ');
          asciiPart += ' ';
        }
      }

      const leftHex = hexParts.slice(0, 8).join(' ');
      const rightHex = hexParts.slice(8, 16).join(' ');
      lines.push(`${offsetHex}  ${leftHex}  ${rightHex}  |${asciiPart}|`);
    }

    if (totalRows > maxRows) {
      lines.push(`... (${bytes.length - maxRows * 16} byte lainnya disembunyikan pada pratinjau; gunakan Unduh File untuk data penuh)`);
    }

    return lines.join('\n');
  }

  function formatByteSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return {
    ALPHABET,
    PLAYFAIR_ALPHABET,
    mod,
    modBig,
    gcd,
    egcd,
    modInverse,
    sanitizeAlpha,
    charToNum,
    numToChar,
    textToUtf8Bytes,
    utf8BytesToText,
    bytesToLatin1,
    latin1ToBytes,
    bytesToBase64,
    base64ToBytes,
    bytesToHex,
    hexToBytes,
    formatHexDump,
    formatByteSize,
  };
});
