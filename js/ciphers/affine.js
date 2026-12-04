(function (root, factory) {
  const utils = typeof module === 'object' && module.exports
    ? require('./utils.js')
    : root.CryptoUtils;
  const api = factory(utils);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.AffineCipher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (U) {
  'use strict';

  const VALID_A_MOD26 = [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25];

  function parseBigIntInput(val, label) {
    const s = String(val ?? '').trim();
    if (!/^-?\d+$/.test(s)) {
      throw new Error(`Nilai ${label} harus berupa bilangan bulat.`);
    }
    return BigInt(s);
  }

  function process(inputText, aInput, bInput, mode = 'encrypt') {
    const cleanText = U.sanitizeAlpha(inputText);
    if (!cleanText) {
      throw new Error('Pesan tidak mengandung karakter alfabet (A-Z).');
    }

    const aRaw = parseBigIntInput(aInput, 'kunci pengali (a)');
    const bRaw = parseBigIntInput(bInput, 'kunci geser (b)');

    const aMod = Number(U.modBig(aRaw, 26n));
    const bMod = Number(U.modBig(bRaw, 26n));
    const aInv = U.modInverse(aMod, 26);

    if (aInv === null) {
      throw new Error(
        `Nilai a = ${aRaw} (≡ ${aMod} mod 26) tidak relatif prima dengan 26 (gcd(${aMod}, 26) ≠ 1). Pilih nilai ganjil selain kelipatan 13, misalnya: ${VALID_A_MOD26.join(', ')}.`
      );
    }

    const isEncrypt = mode === 'encrypt';
    const outChars = new Array(cleanText.length);

    for (let i = 0; i < cleanText.length; i++) {
      const x = U.charToNum(cleanText[i]);
      const val = isEncrypt
        ? U.mod(aMod * x + bMod, 26)
        : U.mod(aInv * (x - bMod), 26);
      outChars[i] = U.numToChar(val);
    }

    return {
      algorithm: 'affine',
      mode,
      normalizedInput: cleanText,
      aRaw: aRaw.toString(),
      bRaw: bRaw.toString(),
      aMod,
      bMod,
      aInv,
      output: outChars.join(''),
    };
  }

  return {
    VALID_A_MOD26,
    encrypt: (text, a, b) => process(text, a, b, 'encrypt'),
    decrypt: (text, a, b) => process(text, a, b, 'decrypt'),
    process,
  };
});
