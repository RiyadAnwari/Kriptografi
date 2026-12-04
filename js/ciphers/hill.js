(function (root, factory) {
  const utils = typeof module === 'object' && module.exports
    ? require('./utils.js')
    : root.CryptoUtils;
  const api = factory(utils);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.HillCipher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (U) {
  'use strict';

  /**
   * Computes exact BigInt determinant of an n x n matrix via Bareiss algorithm (no division rounding).
   */
  function determinantExact(matrix) {
    const n = matrix.length;
    if (n === 1) return BigInt(matrix[0][0]);
    if (n === 2) {
      return BigInt(matrix[0][0]) * BigInt(matrix[1][1]) - BigInt(matrix[0][1]) * BigInt(matrix[1][0]);
    }

    const m = matrix.map((row) => row.map((v) => BigInt(v)));
    let sign = 1n;
    let prevPivot = 1n;

    for (let k = 0; k < n - 1; k++) {
      if (m[k][k] === 0n) {
        let swapRow = -1;
        for (let r = k + 1; r < n; r++) {
          if (m[r][k] !== 0n) {
            swapRow = r;
            break;
          }
        }
        if (swapRow === -1) return 0n;
        [m[k], m[swapRow]] = [m[swapRow], m[k]];
        sign = -sign;
      }

      const pivot = m[k][k];
      for (let i = k + 1; i < n; i++) {
        for (let j = k + 1; j < n; j++) {
          m[i][j] = (m[i][j] * pivot - m[i][k] * m[k][j]) / prevPivot;
        }
      }
      prevPivot = pivot;
    }

    return sign * m[n - 1][n - 1];
  }

  function minorMatrix(matrix, skipRow, skipCol) {
    const res = [];
    for (let r = 0; r < matrix.length; r++) {
      if (r === skipRow) continue;
      const row = [];
      for (let c = 0; c < matrix.length; c++) {
        if (c === skipCol) continue;
        row.push(matrix[r][c]);
      }
      res.push(row);
    }
    return res;
  }

  /**
   * Computes modular inverse of an n x n matrix modulo 26, along with determinant metadata.
   */
  function invertMatrixMod26(matrix) {
    const n = matrix.length;
    if (n < 2) {
      throw new Error('Ukuran matriks kunci Hill minimal 2x2.');
    }
    for (const row of matrix) {
      if (row.length !== n) {
        throw new Error('Matriks kunci Hill harus berbentuk persegi (n x n).');
      }
    }

    const modMatrix = matrix.map((row) => row.map((v) => U.mod(Number(v), 26)));
    const det = determinantExact(modMatrix);
    const detMod = Number(U.modBig(det, 26n));
    const detInv = U.modInverse(detMod, 26);

    if (detInv === null) {
      return {
        valid: false,
        modMatrix,
        det: det.toString(),
        detMod,
        detInv: null,
        inverseMatrix: null,
      };
    }

    const inverseMatrix = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const sub = minorMatrix(modMatrix, r, c);
        const subDet = determinantExact(sub);
        const cofactorSign = (r + c) % 2 === 0 ? 1n : -1n;
        const adjEntry = Number(U.modBig(cofactorSign * subDet, 26n));
        // Note: adjugate is transpose of cofactor matrix, so (r, c) goes to [c][r]
        inverseMatrix[c][r] = U.mod(detInv * adjEntry, 26);
      }
    }

    return {
      valid: true,
      modMatrix,
      det: det.toString(),
      detMod,
      detInv,
      inverseMatrix,
    };
  }

  /**
   * Converts an arbitrary-length alphabetic key string into an n x n matrix.
   * Uses explicit size if given, otherwise chooses smallest n >= 2 with n*n >= key.length.
   * Remaining cells (if key is shorter than n*n) are filled with sequential alphabet letters
   * (or identity pattern if needed) cleanly and deterministically.
   */
  function keyTextToMatrix(keyText, requestedSize = null) {
    const clean = U.sanitizeAlpha(keyText);
    if (!clean) {
      throw new Error('Kunci teks Hill harus mengandung minimal 1 huruf alfabet (A-Z).');
    }

    let n = requestedSize;
    if (!n) {
      n = Math.max(2, Math.ceil(Math.sqrt(clean.length)));
    }
    if (n > 6) {
      throw new Error('Ukuran matriks maksimal yang didukung dari teks otomatis adalah 6x6 (36 huruf).');
    }

    const total = n * n;
    const nums = new Array(total);
    for (let i = 0; i < total; i++) {
      if (i < clean.length) {
        nums[i] = U.charToNum(clean[i]);
      } else {
        // Fill remaining cells cyclically from clean key or identity-like offset
        nums[i] = U.charToNum(clean[i % clean.length]);
      }
    }

    const matrix = [];
    for (let r = 0; r < n; r++) {
      matrix.push(nums.slice(r * n, (r + 1) * n));
    }
    return { matrix, size: n, usedKey: clean };
  }

  /**
   * Generates a random invertible n x n matrix modulo 26.
   */
  function generateRandomInvertibleMatrix(n = 3) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const matrix = Array.from({ length: n }, () =>
        Array.from({ length: n }, () => Math.floor(Math.random() * 26))
      );
      const info = invertMatrixMod26(matrix);
      if (info.valid) return matrix;
    }
    // Fallback guaranteed invertible upper-triangular matrix with 1s on diagonal
    return Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => (r === c ? 1 : r < c ? 3 : 0))
    );
  }

  /**
   * Minimal adjustment on a singular matrix (trying bottom-right cell 0..25,
   * then diagonal cells) to produce a valid invertible matrix mod 26.
   */
  function makeInvertible(matrix) {
    const base = matrix.map((r) => r.map((v) => U.mod(Number(v), 26)));
    if (invertMatrixMod26(base).valid) return base;

    const n = base.length;
    for (let r = n - 1; r >= 0; r--) {
      for (let c = n - 1; c >= 0; c--) {
        const candidate = base.map((row) => [...row]);
        for (let val = 0; val < 26; val++) {
          candidate[r][c] = val;
          if (invertMatrixMod26(candidate).valid) return candidate;
        }
      }
    }
    return generateRandomInvertibleMatrix(n);
  }

  function process(inputText, keyMatrix, mode = 'encrypt') {
    const cleanRaw = U.sanitizeAlpha(inputText);
    if (!cleanRaw) {
      throw new Error('Pesan tidak mengandung karakter alfabet (A-Z).');
    }

    const analysis = invertMatrixMod26(keyMatrix);
    if (!analysis.valid) {
      throw new Error(
        `Matriks kunci tidak memiliki invers modulo 26 (det = ${analysis.det} ≡ ${analysis.detMod} mod 26, gcd(${analysis.detMod}, 26) ≠ 1). Ubah nilai matriks agar determinannya ganjil dan bukan kelipatan 13.`
      );
    }

    const n = analysis.modMatrix.length;
    const isEncrypt = mode === 'encrypt';
    let prepared = cleanRaw;
    let paddingCount = 0;

    if (isEncrypt) {
      const rem = prepared.length % n;
      if (rem !== 0) {
        paddingCount = n - rem;
        prepared += 'X'.repeat(paddingCount);
      }
    } else if (prepared.length % n !== 0) {
      throw new Error(
        `Panjang cipherteks Hill (${prepared.length} huruf) harus merupakan kelipatan ukuran matriks (${n}).`
      );
    }

    const activeMatrix = isEncrypt ? analysis.modMatrix : analysis.inverseMatrix;
    const outChars = new Array(prepared.length);
    const blocks = [];

    for (let i = 0; i < prepared.length; i += n) {
      const vec = [];
      for (let j = 0; j < n; j++) {
        vec.push(U.charToNum(prepared[i + j]));
      }
      const resVec = new Array(n);
      for (let r = 0; r < n; r++) {
        let sum = 0;
        for (let c = 0; c < n; c++) {
          sum += activeMatrix[r][c] * vec[c];
        }
        resVec[r] = U.mod(sum, 26);
        outChars[i + r] = U.numToChar(resVec[r]);
      }
      blocks.push({
        inText: prepared.slice(i, i + n),
        inVec: vec,
        outVec: resVec,
        outText: outChars.slice(i, i + n).join(''),
      });
    }

    return {
      algorithm: 'hill',
      mode,
      size: n,
      normalizedInput: cleanRaw,
      preparedInput: prepared,
      paddingCount,
      keyMatrix: analysis.modMatrix,
      inverseMatrix: analysis.inverseMatrix,
      det: analysis.det,
      detMod: analysis.detMod,
      detInv: analysis.detInv,
      blocks,
      output: outChars.join(''),
    };
  }

  return {
    determinantExact,
    invertMatrixMod26,
    keyTextToMatrix,
    generateRandomInvertibleMatrix,
    makeInvertible,
    encrypt: (text, matrix) => process(text, matrix, 'encrypt'),
    decrypt: (text, matrix) => process(text, matrix, 'decrypt'),
    process,
  };
});
