(function (root, factory) {
  const utils = typeof module === 'object' && module.exports
    ? require('./utils.js')
    : root.CryptoUtils;
  const api = factory(utils);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.VigenereCipher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (U) {
  'use strict';

  function process(inputText, keyText, mode = 'encrypt') {
    const cleanText = U.sanitizeAlpha(inputText);
    const cleanKey = U.sanitizeAlpha(keyText);

    if (!cleanText) {
      throw new Error('Pesan tidak mengandung karakter alfabet (A-Z).');
    }
    if (!cleanKey) {
      throw new Error('Kunci harus mengandung minimal 1 huruf alfabet (A-Z).');
    }

    const isEncrypt = mode === 'encrypt';
    const outChars = new Array(cleanText.length);
    const keyStreamChars = new Array(cleanText.length);

    for (let i = 0; i < cleanText.length; i++) {
      const kCh = cleanKey[i % cleanKey.length];
      keyStreamChars[i] = kCh;
      const p = U.charToNum(cleanText[i]);
      const k = U.charToNum(kCh);
      const val = isEncrypt ? U.mod(p + k, 26) : U.mod(p - k, 26);
      outChars[i] = U.numToChar(val);
    }

    return {
      algorithm: 'vigenere',
      mode,
      normalizedInput: cleanText,
      normalizedKey: cleanKey,
      keyStream: keyStreamChars.join(''),
      output: outChars.join(''),
    };
  }

  return {
    encrypt: (text, key) => process(text, key, 'encrypt'),
    decrypt: (text, key) => process(text, key, 'decrypt'),
    process,
  };
});
