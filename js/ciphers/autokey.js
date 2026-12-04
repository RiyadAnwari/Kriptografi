(function (root, factory) {
  const utils = typeof module === 'object' && module.exports
    ? require('./utils.js')
    : root.CryptoUtils;
  const api = factory(utils);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.AutoKeyVigenereCipher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (U) {
  'use strict';

  function process(inputText, keyText, mode = 'encrypt') {
    const cleanText = U.sanitizeAlpha(inputText);
    const cleanKey = U.sanitizeAlpha(keyText);

    if (!cleanText) {
      throw new Error('Pesan tidak mengandung karakter alfabet (A-Z).');
    }
    if (!cleanKey) {
      throw new Error('Kunci awal harus mengandung minimal 1 huruf alfabet (A-Z).');
    }

    const isEncrypt = mode === 'encrypt';
    const outChars = new Array(cleanText.length);
    const keyStreamChars = new Array(cleanText.length);

    if (isEncrypt) {
      const fullKey = (cleanKey + cleanText).slice(0, cleanText.length);
      for (let i = 0; i < cleanText.length; i++) {
        keyStreamChars[i] = fullKey[i];
        const p = U.charToNum(cleanText[i]);
        const k = U.charToNum(fullKey[i]);
        outChars[i] = U.numToChar(p + k);
      }
    } else {
      for (let i = 0; i < cleanText.length; i++) {
        const kCh = i < cleanKey.length ? cleanKey[i] : outChars[i - cleanKey.length];
        keyStreamChars[i] = kCh;
        const c = U.charToNum(cleanText[i]);
        const k = U.charToNum(kCh);
        outChars[i] = U.numToChar(c - k);
      }
    }

    return {
      algorithm: 'autokey',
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
