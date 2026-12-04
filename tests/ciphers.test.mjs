import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const U = require('../js/ciphers/utils.js');
const Vigenere = require('../js/ciphers/vigenere.js');
const AutoKey = require('../js/ciphers/autokey.js');
const Extended = require('../js/ciphers/extendedVigenere.js');
const Playfair = require('../js/ciphers/playfair.js');
const Affine = require('../js/ciphers/affine.js');
const Hill = require('../js/ciphers/hill.js');

test('Vigenere standard strips non-alpha and round-trips cleanly', () => {
  const plain = 'This is a secret message! 12345 @#$';
  const key = 'sony-123';
  const enc = Vigenere.encrypt(plain, key);
  assert.equal(enc.normalizedInput, 'THISISASECRETMESSAGE');
  assert.equal(enc.normalizedKey, 'SONY');
  assert.match(enc.output, /^[A-Z]+$/);

  const dec = Vigenere.decrypt(enc.output, key);
  assert.equal(dec.output, 'THISISASECRETMESSAGE');

  // Known textbook vector: ATTACKATDAWN with LEMON -> LXFOPVEFRNHR
  assert.equal(Vigenere.encrypt('ATTACKATDAWN', 'LEMON').output, 'LXFOPVEFRNHR');
  assert.equal(Vigenere.decrypt('LXFOPVEFRNHR', 'LEMON').output, 'ATTACKATDAWN');
});

test('Auto-Key Vigenere round-trips and uses plaintext in keystream', () => {
  const plain = 'negara penghasil minyak 2026!';
  const key = 'indo';
  const enc = AutoKey.encrypt(plain, key);
  assert.equal(enc.normalizedInput, 'NEGARAPENGHASILMINYAK');
  assert.equal(enc.keyStream, 'INDONEGARAPENGHASILMI');
  assert.match(enc.output, /^[A-Z]+$/);

  const dec = AutoKey.decrypt(enc.output, key);
  assert.equal(dec.output, 'NEGARAPENGHASILMINYAK');

  // Hand-verified vector: ATTACKATDAWN with keystream QUEENATTACKA -> QNXEPKTMDCGN
  assert.equal(AutoKey.encrypt('ATTACKATDAWN', 'QUEEN').output, 'QNXEPKTMDCGN');
  assert.equal(AutoKey.decrypt('QNXEPKTMDCGN', 'QUEEN').output, 'ATTACKATDAWN');
});

test('Extended Vigenere handles all 256 byte values and binary round-trips identically', () => {
  const binary = new Uint8Array(256);
  for (let i = 0; i < 256; i++) binary[i] = i;

  const key = 'KunciRahasia256!@#';
  const enc = Extended.encryptBytes(binary, key);
  assert.equal(enc.outputBytes.length, 256);
  assert.notDeepEqual(enc.outputBytes, binary);

  const dec = Extended.decryptBytes(enc.outputBytes, key);
  assert.deepEqual(dec.outputBytes, binary);

  // Also test UTF-8 text with punctuation, numbers, emojis
  const text = 'Project Akhir MK Kriptografi 2026 — 100% Akurat!';
  const utf8 = U.textToUtf8Bytes(text);
  const encText = Extended.encryptBytes(utf8, '12345');
  const decText = Extended.decryptBytes(encText.outputBytes, '12345');
  assert.equal(U.utf8BytesToText(decText.outputBytes), text);
});

test('Playfair builds 5x5 matrix (J->I), handles repeated letters, and round-trips', () => {
  // Classic textbook vector: HIDE THE GOLD IN THE TREE STUMP with PLAYFAIR EXAMPLE -> BMODZBXDNABEKUDMUIXMMOUVIF
  const enc = Playfair.encrypt('HIDE THE GOLD IN THE TREE STUMP', 'PLAYFAIR EXAMPLE');
  assert.equal(enc.matrix.length, 5);
  assert.equal(enc.output, 'BMODZBXDNABEKUDMUIXMMOUVIF');

  const dec = Playfair.decrypt(enc.output, 'PLAYFAIR EXAMPLE');
  assert.equal(dec.output, 'HIDETHEGOLDINTHETREESTUMP'.replace('TREESTUMP', 'TREXESTUMP'));
  // Specifically: TREE -> TR EX ES TU MP -> TREXESTUMP
  assert.equal(dec.output, 'HIDETHEGOLDINTHETREXESTUMP');

  // Test double X edge case and trailing odd letter
  const encXX = Playfair.encrypt('XXA', 'JALAN GANESHA');
  const decXX = Playfair.decrypt(encXX.output, 'JALAN GANESHA');
  assert.equal(decXX.output.length % 2, 0);
});

test('Affine Cipher validates coprime a and round-trips with large/negative keys', () => {
  // Textbook example: a=5, b=8, "AFFINE CIPHER" -> "IHHWVCSWFRCP"
  const enc = Affine.encrypt('AFFINE CIPHER 123!', 5, 8);
  assert.equal(enc.normalizedInput, 'AFFINECIPHER');
  assert.equal(enc.output, 'IHHWVCSWFRCP');

  const dec = Affine.decrypt(enc.output, 5, 8);
  assert.equal(dec.output, 'AFFINECIPHER');

  // Arbitrary large/negative b and a
  const encLarge = Affine.encrypt('KRIPTOGRAFI', 7 + 26 * 100, -123456);
  const decLarge = Affine.decrypt(encLarge.output, 7 + 26 * 100, -123456);
  assert.equal(decLarge.output, 'KRIPTOGRAFI');

  assert.throws(() => Affine.encrypt('TEST', 4, 5), /relatif prima/);
  assert.throws(() => Affine.encrypt('TEST', 13, 5), /relatif prima/);
});

test('Hill Cipher handles 2x2, 3x3, 4x4 matrices, validates invertibility, and round-trips', () => {
  // 2x2 textbook: K = [[3, 3], [2, 5]], HELP -> HIAT
  const k2 = [
    [3, 3],
    [2, 5],
  ];
  const enc2 = Hill.encrypt('HELP', k2);
  assert.equal(enc2.output, 'HIAT');
  assert.equal(Hill.decrypt('HIAT', k2).output, 'HELP');

  // 3x3 textbook: GYBNQKURP -> [[6,24,1],[13,16,10],[20,17,15]], ACT -> POH
  const { matrix: k3 } = Hill.keyTextToMatrix('GYBNQKURP', 3);
  const enc3 = Hill.encrypt('ACT!', k3);
  assert.equal(enc3.output, 'POH');
  assert.equal(Hill.decrypt('POH', k3).output, 'ACT');

  // 4x4 random invertible matrix round-trip with padding
  const k4 = Hill.generateRandomInvertibleMatrix(4);
  const enc4 = Hill.encrypt('KRIPTOGRAFI KLASIK 2026', k4);
  assert.equal(enc4.paddingCount, 3); // 17 letters -> padded to 20 with XXX
  const dec4 = Hill.decrypt(enc4.output, k4);
  assert.equal(dec4.output, 'KRIPTOGRAFIKLASIKXXX');

  // Non-invertible matrix check (det even) and makeInvertible repair
  const singular = [[2, 4], [1, 2]];
  assert.throws(() => Hill.encrypt('TEST', singular), /tidak memiliki invers/);
  const repaired = Hill.makeInvertible(singular);
  assert.equal(Hill.invertMatrixMod26(repaired).valid, true);
  assert.equal(Hill.decrypt(Hill.encrypt('TEST', repaired).output, repaired).output, 'TEST');

  // 5x5 Hill matrix test
  const k5 = Hill.generateRandomInvertibleMatrix(5);
  const enc5 = Hill.encrypt('KRIPTOGRAFIKLASIK', k5);
  assert.equal(Hill.decrypt(enc5.output, k5).output, 'KRIPTOGRAFIKLASIKXXX');
});
