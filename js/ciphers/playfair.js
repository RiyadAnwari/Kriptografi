(function (root, factory) {
  const utils = typeof module === 'object' && module.exports
    ? require('./utils.js')
    : root.CryptoUtils;
  const api = factory(utils);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.PlayfairCipher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (U) {
  'use strict';

  /**
   * Builds the 5x5 Playfair key square (I and J share the same cell 'I').
   */
  function buildMatrix(keyText) {
    const cleanKey = U.sanitizeAlpha(keyText).replace(/J/g, 'I');
    if (!cleanKey) {
      throw new Error('Kunci Playfair harus mengandung minimal 1 huruf alfabet (A-Z).');
    }

    const seen = new Set();
    const flat = [];

    for (const ch of cleanKey) {
      if (!seen.has(ch)) {
        seen.add(ch);
        flat.push(ch);
      }
    }

    for (const ch of U.PLAYFAIR_ALPHABET) {
      if (!seen.has(ch)) {
        seen.add(ch);
        flat.push(ch);
      }
    }

    const matrix = [];
    const positions = {};
    for (let r = 0; r < 5; r++) {
      const row = flat.slice(r * 5, r * 5 + 5);
      matrix.push(row);
      for (let c = 0; c < 5; c++) {
        positions[row[c]] = { row: r, col: c };
      }
    }

    return { cleanKey, matrix, positions };
  }

  /**
   * Splits normalized plaintext into Playfair bigrams, inserting 'X' (or 'Q' for 'XX')
   * between identical consecutive letters and padding an odd trailing letter.
   */
  function prepareEncryptBigrams(cleanText) {
    const text = cleanText.replace(/J/g, 'I');
    const bigrams = [];
    let i = 0;

    while (i < text.length) {
      const a = text[i];
      if (i + 1 >= text.length) {
        const pad = a === 'X' ? 'Z' : 'X';
        bigrams.push({ pair: [a, pad], rule: 'padding' });
        i += 1;
      } else if (text[i + 1] === a) {
        const sep = a === 'X' ? 'Q' : 'X';
        bigrams.push({ pair: [a, sep], rule: 'separator' });
        i += 1;
      } else {
        bigrams.push({ pair: [a, text[i + 1]], rule: 'normal' });
        i += 2;
      }
    }

    return bigrams;
  }

  function prepareDecryptBigrams(cleanText) {
    const text = cleanText.replace(/J/g, 'I');
    if (text.length % 2 !== 0) {
      throw new Error('Panjang cipherteks Playfair harus genap (kelipatan 2 huruf).');
    }
    const bigrams = [];
    for (let i = 0; i < text.length; i += 2) {
      bigrams.push({ pair: [text[i], text[i + 1]], rule: 'normal' });
    }
    return bigrams;
  }

  function transformPair(a, b, matrix, positions, direction) {
    const p1 = positions[a];
    const p2 = positions[b];
    const shift = direction === 'encrypt' ? 1 : 4; // +1 or -1 mod 5

    if (p1.row === p2.row) {
      return {
        out: [matrix[p1.row][(p1.col + shift) % 5], matrix[p2.row][(p2.col + shift) % 5]],
        transformType: 'baris',
      };
    }
    if (p1.col === p2.col) {
      return {
        out: [matrix[(p1.row + shift) % 5][p1.col], matrix[(p2.row + shift) % 5][p2.col]],
        transformType: 'kolom',
      };
    }
    return {
      out: [matrix[p1.row][p2.col], matrix[p2.row][p1.col]],
      transformType: 'persegi',
    };
  }

  function process(inputText, keyText, mode = 'encrypt') {
    const cleanRaw = U.sanitizeAlpha(inputText);
    if (!cleanRaw) {
      throw new Error('Pesan tidak mengandung karakter alfabet (A-Z).');
    }

    const { cleanKey, matrix, positions } = buildMatrix(keyText);
    const isEncrypt = mode === 'encrypt';
    const bigrams = isEncrypt
      ? prepareEncryptBigrams(cleanRaw)
      : prepareDecryptBigrams(cleanRaw);

    const pairs = bigrams.map((item) => {
      const { out, transformType } = transformPair(
        item.pair[0],
        item.pair[1],
        matrix,
        positions,
        mode
      );
      return {
        inputPair: item.pair.join(''),
        outputPair: out.join(''),
        prepRule: item.rule,
        transformType,
      };
    });

    return {
      algorithm: 'playfair',
      mode,
      normalizedInput: cleanRaw.replace(/J/g, 'I'),
      preparedInput: pairs.map((p) => p.inputPair).join(''),
      normalizedKey: cleanKey,
      matrix,
      pairs,
      output: pairs.map((p) => p.outputPair).join(''),
    };
  }

  return {
    buildMatrix,
    encrypt: (text, key) => process(text, key, 'encrypt'),
    decrypt: (text, key) => process(text, key, 'decrypt'),
    process,
  };
});
