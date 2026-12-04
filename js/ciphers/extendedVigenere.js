(function (root, factory) {
  const utils = typeof module === 'object' && module.exports
    ? require('./utils.js')
    : root.CryptoUtils;
  const api = factory(utils);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.ExtendedVigenereCipher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (U) {
  'use strict';

  function resolveKeyBytes(keyInput, keyFormat = 'text') {
    if (keyInput instanceof Uint8Array) {
      if (keyInput.length === 0) throw new Error('Kunci tidak boleh kosong.');
      return keyInput;
    }
    const str = String(keyInput ?? '');
    if (!str) {
      throw new Error('Kunci tidak boleh kosong.');
    }
    if (keyFormat === 'hex') {
      const bytes = U.hexToBytes(str);
      if (bytes.length === 0) throw new Error('Kunci Hex tidak boleh kosong.');
      return bytes;
    }
    return U.textToUtf8Bytes(str);
  }

  function processBytes(inputBytes, keyInput, mode = 'encrypt', keyFormat = 'text') {
    if (!(inputBytes instanceof Uint8Array) || inputBytes.length === 0) {
      throw new Error('Data masukan tidak boleh kosong.');
    }
    const keyBytes = resolveKeyBytes(keyInput, keyFormat);
    const isEncrypt = mode === 'encrypt';
    const out = new Uint8Array(inputBytes.length);

    for (let i = 0; i < inputBytes.length; i++) {
      const b = inputBytes[i];
      const k = keyBytes[i % keyBytes.length];
      out[i] = isEncrypt ? (b + k) & 0xff : (b - k + 256) & 0xff;
    }

    return {
      algorithm: 'extended',
      mode,
      inputBytes,
      keyBytes,
      outputBytes: out,
    };
  }

  return {
    resolveKeyBytes,
    processBytes,
    encryptBytes: (bytes, key, keyFormat = 'text') => processBytes(bytes, key, 'encrypt', keyFormat),
    decryptBytes: (bytes, key, keyFormat = 'text') => processBytes(bytes, key, 'decrypt', keyFormat),
  };
});
