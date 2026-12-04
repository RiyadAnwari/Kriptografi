(function (root) {
  'use strict';

  const U = root.CryptoUtils;

  function clearEl(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function el(tag, className, textContent) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  }

  function renderKeystreamTable(container, inputStr, keyStr, outputStr, mode, titleLabel) {
    const limit = Math.min(inputStr.length, 32);
    const wrap = el('div');

    if (inputStr.length > limit) {
      wrap.appendChild(
        el(
          'p',
          'field-caption',
          `Menampilkan ${limit} karakter pertama dari total ${inputStr.length} karakter (${titleLabel}).`
        )
      );
    }

    const scroll = el('div', 'stream-scroll');
    const table = el('table', 'stream-table');

    const rows = [
      { label: mode === 'encrypt' ? 'Plainteks' : 'Cipherteks', chars: inputStr.slice(0, limit), cls: '' },
      { label: 'Kunci (Kᵢ)', chars: keyStr.slice(0, limit), cls: '' },
      {
        label: mode === 'encrypt' ? 'P + K mod 26' : 'C - K mod 26',
        chars: Array.from({ length: limit }, (_, i) => {
          const a = U.charToNum(inputStr[i]);
          const b = U.charToNum(keyStr[i]);
          const r = mode === 'encrypt' ? U.mod(a + b, 26) : U.mod(a - b, 26);
          return mode === 'encrypt' ? `${a}+${b}=${r}` : `${a}-${b}=${r}`;
        }),
        cls: '',
        isArray: true,
      },
      { label: mode === 'encrypt' ? 'Cipherteks' : 'Plainteks', chars: outputStr.slice(0, limit), cls: 'stream-out' },
    ];

    for (const r of rows) {
      const tr = el('tr');
      tr.appendChild(el('th', '', r.label));
      for (let i = 0; i < limit; i++) {
        const val = r.isArray ? r.chars[i] : r.chars[i];
        tr.appendChild(el('td', r.cls, val));
      }
      table.appendChild(tr);
    }

    scroll.appendChild(table);
    wrap.appendChild(scroll);
    container.appendChild(wrap);
  }

  function renderExtendedPreview(container, result) {
    const limit = Math.min(result.inputBytes.length, 20);
    const wrap = el('div');

    if (result.inputBytes.length > limit) {
      wrap.appendChild(
        el(
          'p',
          'field-caption',
          `Menampilkan ${limit} byte pertama dari total ${result.inputBytes.length} byte (domain 0–255).`
        )
      );
    }

    const scroll = el('div', 'stream-scroll');
    const table = el('table', 'stream-table');

    const trIn = el('tr');
    trIn.appendChild(el('th', '', 'Byte Masuk'));
    const trKey = el('tr');
    trKey.appendChild(el('th', '', 'Byte Kunci'));
    const trOp = el('tr');
    trOp.appendChild(el('th', '', result.mode === 'encrypt' ? '+ mod 256' : '- mod 256'));
    const trOut = el('tr');
    trOut.appendChild(el('th', '', 'Byte Keluar'));

    for (let i = 0; i < limit; i++) {
      const bIn = result.inputBytes[i];
      const bKey = result.keyBytes[i % result.keyBytes.length];
      const bOut = result.outputBytes[i];

      trIn.appendChild(el('td', '', `0x${bIn.toString(16).padStart(2, '0')} (${bIn})`));
      trKey.appendChild(el('td', '', `0x${bKey.toString(16).padStart(2, '0')} (${bKey})`));
      trOp.appendChild(
        el('td', '', result.mode === 'encrypt' ? `${bIn}+${bKey}` : `${bIn}-${bKey}`)
      );
      trOut.appendChild(el('td', 'stream-out', `0x${bOut.toString(16).padStart(2, '0')} (${bOut})`));
    }

    table.append(trIn, trKey, trOp, trOut);
    scroll.appendChild(table);
    wrap.appendChild(scroll);
    container.appendChild(wrap);
  }

  function renderPlayfair(container, result) {
    const split = el('div', 'vis-split');

    // 5x5 Matrix
    const left = el('div');
    left.appendChild(el('div', 'matrix-card-title', 'Matriks Kunci 5×5 (I/J digabung)'));
    const grid = el('div', 'playfair-grid');
    const keySet = new Set(result.normalizedKey.split(''));
    const cellMap = {};

    let idx = 0;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const ch = result.matrix[r][c];
        const cell = el('div', `pf-cell ${keySet.has(ch) ? 'from-key' : ''}`, ch === 'I' ? 'I/J' : ch);
        cell.style.animationDelay = `${idx * 14}ms`;
        idx++;
        cellMap[ch] = cell;
        grid.appendChild(cell);
      }
    }
    left.appendChild(grid);

    const legend = el('div', 'pf-legend');
    legend.innerHTML =
      '<span><i class="pf-dot pf-dot-key"></i>Kunci</span>' +
      '<span><i class="pf-dot pf-dot-in"></i>Masuk</span>' +
      '<span><i class="pf-dot pf-dot-out"></i>Keluar</span>';
    left.appendChild(legend);

    // Bigrams
    const right = el('div');
    right.appendChild(
      el('div', 'matrix-card-title', `Pasangan Digraf (${result.pairs.length} pasang — arahkan/klik untuk sorot matriks)`)
    );
    const list = el('div', 'bigram-list');
    const inspectorNote = el(
      'div',
      'pf-inspector-note',
      'Arahkan kursor atau klik pasangan digraf di atas untuk melihat posisinya pada matriks 5×5.'
    );

    const ruleDescriptions = {
      baris: result.mode === 'encrypt' ? 'sebaris (geser kanan mod 5)' : 'sebaris (geser kiri mod 5)',
      kolom: result.mode === 'encrypt' ? 'sekolom (geser bawah mod 5)' : 'sekolom (geser atas mod 5)',
      persegi: 'berbeda baris & kolom (tukar indeks kolom)',
    };

    function highlightPair(pairObj, chipEl) {
      Object.values(cellMap).forEach((c) => c.classList.remove('pf-in', 'pf-out'));
      list.querySelectorAll('.bigram-chip').forEach((ch) => ch.classList.remove('active'));
      if (!pairObj) return;

      chipEl.classList.add('active');
      const [inA, inB] = pairObj.inputPair.split('');
      const [outA, outB] = pairObj.outputPair.split('');
      if (cellMap[inA]) cellMap[inA].classList.add('pf-in');
      if (cellMap[inB]) cellMap[inB].classList.add('pf-in');
      if (cellMap[outA]) cellMap[outA].classList.add('pf-out');
      if (cellMap[outB]) cellMap[outB].classList.add('pf-out');

      inspectorNote.textContent = `Digraf ${pairObj.inputPair} → ${pairObj.outputPair} menggunakan aturan ${ruleDescriptions[pairObj.transformType]}.`;
    }

    const maxShow = Math.min(result.pairs.length, 48);
    for (let i = 0; i < maxShow; i++) {
      const p = result.pairs[i];
      const chip = el('button', 'bigram-chip');
      chip.type = 'button';
      chip.appendChild(el('span', '', `${p.inputPair} → ${p.outputPair}`));
      chip.appendChild(el('span', 'rule-tag', p.transformType));
      chip.addEventListener('mouseenter', () => highlightPair(p, chip));
      chip.addEventListener('click', () => highlightPair(p, chip));
      list.appendChild(chip);
    }
    right.appendChild(list);
    right.appendChild(inspectorNote);

    if (result.pairs.length > maxShow) {
      right.appendChild(
        el('p', 'field-caption', `+ ${result.pairs.length - maxShow} pasang digraf lainnya.`)
      );
    }

    split.append(left, right);
    container.appendChild(split);
  }

  function renderAffine(container, result) {
    const box = el('div', 'matrix-card');
    const title = el('div', 'matrix-card-title');
    title.innerHTML = `Parameter Kunci Affine: a = ${result.aRaw} (≡ ${result.aMod} mod 26), b = ${result.bRaw} (≡ ${result.bMod} mod 26), a<sup>-1</sup> = ${result.aInv}`;
    box.appendChild(title);
    container.appendChild(box);

    const spacer = el('div');
    spacer.style.height = '10px';
    container.appendChild(spacer);

    const limit = Math.min(result.normalizedInput.length, 24);
    const scroll = el('div', 'stream-scroll');
    const table = el('table', 'stream-table');

    const trIn = el('tr');
    trIn.appendChild(el('th', '', result.mode === 'encrypt' ? 'Plainteks (x)' : 'Cipherteks (y)'));
    const trCalc = el('tr');
    const thCalc = el('th');
    thCalc.innerHTML =
      result.mode === 'encrypt'
        ? `(${result.aMod}·x + ${result.bMod}) mod 26`
        : `${result.aInv}·(y - ${result.bMod}) mod 26`;
    trCalc.appendChild(thCalc);
    const trOut = el('tr');
    trOut.appendChild(el('th', '', result.mode === 'encrypt' ? 'Cipherteks' : 'Plainteks'));

    for (let i = 0; i < limit; i++) {
      const chIn = result.normalizedInput[i];
      const chOut = result.output[i];
      const x = U.charToNum(chIn);
      const y = U.charToNum(chOut);
      trIn.appendChild(el('td', '', `${chIn} (${x})`));
      trCalc.appendChild(el('td', '', `${y}`));
      trOut.appendChild(el('td', 'stream-out', chOut));
    }

    table.append(trIn, trCalc, trOut);
    scroll.appendChild(table);
    container.appendChild(scroll);
  }

  function renderMatrixBlock(titleHtml, matrix) {
    const n = matrix.length;
    const card = el('div', 'matrix-card');
    const titleEl = el('div', 'matrix-card-title');
    titleEl.innerHTML = titleHtml;
    card.appendChild(titleEl);
    const grid = el('div', 'matrix-display');
    grid.style.gridTemplateColumns = `repeat(${n}, minmax(34px, auto))`;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        grid.appendChild(el('div', 'matrix-display-cell', String(matrix[r][c])));
      }
    }
    card.appendChild(grid);
    return card;
  }

  function renderHill(container, result) {
    const matricesRow = el('div', 'hill-vis-matrices');
    matricesRow.appendChild(renderMatrixBlock(`Matriks Kunci K (${result.size}×${result.size})`, result.keyMatrix));
    matricesRow.appendChild(
      renderMatrixBlock(`Matriks Invers K<sup>-1</sup> mod 26`, result.inverseMatrix)
    );
    container.appendChild(matricesRow);

    const metaNote = el('p', 'field-caption');
    metaNote.innerHTML =
      `det(K) = ${result.det} ≡ ${result.detMod} (mod 26), det(K)<sup>-1</sup> = ${result.detInv}` +
      (result.paddingCount > 0 ? ` · Padding ${result.paddingCount} huruf 'X' ditambahkan di akhir.` : '');
    metaNote.style.marginBottom = '10px';
    container.appendChild(metaNote);

    const limit = Math.min(result.blocks.length, 16);
    const scroll = el('div', 'stream-scroll');
    const table = el('table', 'stream-table');

    const trIn = el('tr');
    trIn.appendChild(el('th', '', 'Blok Masuk'));
    const trVecIn = el('tr');
    trVecIn.appendChild(el('th', '', 'Vektor P/C'));
    const trVecOut = el('tr');
    trVecOut.appendChild(el('th', '', 'Hasil Mod 26'));
    const trOut = el('tr');
    trOut.appendChild(el('th', '', 'Blok Keluar'));

    for (let i = 0; i < limit; i++) {
      const b = result.blocks[i];
      trIn.appendChild(el('td', '', b.inText));
      trVecIn.appendChild(el('td', '', `[${b.inVec.join(', ')}]`));
      trVecOut.appendChild(el('td', '', `[${b.outVec.join(', ')}]`));
      trOut.appendChild(el('td', 'stream-out', b.outText));
    }

    table.append(trIn, trVecIn, trVecOut, trOut);
    scroll.appendChild(table);
    container.appendChild(scroll);
  }

  function render(container, result) {
    clearEl(container);
    if (!result) {
      container.appendChild(
        el(
          'div',
          'empty-visualizer',
          'Jalankan enkripsi atau dekripsi untuk melihat detail pembentukan kunci, matriks, atau aliran karakter.'
        )
      );
      return;
    }

    switch (result.algorithm) {
      case 'vigenere':
        renderKeystreamTable(
          container,
          result.normalizedInput,
          result.keyStream,
          result.output,
          result.mode,
          'kunci berulang'
        );
        break;
      case 'autokey':
        renderKeystreamTable(
          container,
          result.normalizedInput,
          result.keyStream,
          result.output,
          result.mode,
          'kunci otomatis'
        );
        break;
      case 'extended':
        renderExtendedPreview(container, result);
        break;
      case 'playfair':
        renderPlayfair(container, result);
        break;
      case 'affine':
        renderAffine(container, result);
        break;
      case 'hill':
        renderHill(container, result);
        break;
    }
  }

  function computeDistribution(items, isBytes) {
    const counts = new Map();
    for (let i = 0; i < items.length; i++) {
      const key = isBytes ? `0x${items[i].toString(16).padStart(2, '0')}` : items[i];
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const total = items.length || 1;
    let entropy = 0;
    for (const cnt of counts.values()) {
      const p = cnt / total;
      entropy -= p * Math.log2(p);
    }
    const top = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({ label, count, pct: (count / total) * 100 }));
    return { top, entropy, unique: counts.size, total };
  }

  function renderFrequencyCard(title, dist, isOutput) {
    const card = el('div', 'freq-card');
    card.appendChild(
      el('div', 'freq-title', `${title} (${dist.unique} simbol unik · Entropi ${dist.entropy.toFixed(2)} bit)`)
    );
    const maxPct = dist.top[0]?.pct || 100;
    for (const item of dist.top) {
      const row = el('div', 'freq-row');
      row.appendChild(el('span', '', item.label));
      const track = el('div', 'freq-track');
      const fill = el('div', `freq-fill ${isOutput ? 'out-fill' : ''}`);
      fill.style.width = `${Math.max(4, (item.pct / maxPct) * 100)}%`;
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('span', '', `${item.pct.toFixed(1)}%`));
      card.appendChild(row);
    }
    return card;
  }

  function renderFrequency(container, badgeEl, result) {
    clearEl(container);
    if (!result) return;

    const isExt = result.algorithm === 'extended';
    const inItems = isExt ? result.inputBytes : result.normalizedInput;
    const outItems = isExt ? result.outputBytes : result.output;

    const inDist = computeDistribution(inItems, isExt);
    const outDist = computeDistribution(outItems, isExt);

    const delta = outDist.entropy - inDist.entropy;
    const sign = delta >= 0 ? '+' : '';
    badgeEl.textContent = `Δ Entropi: ${sign}${delta.toFixed(2)} bit/simbol`;

    container.appendChild(renderFrequencyCard('Top-5 Simbol Masukan', inDist, false));
    container.appendChild(renderFrequencyCard('Top-5 Simbol Keluaran', outDist, true));
  }

  root.CipherVisualizer = { render, renderFrequency };
})(typeof globalThis !== 'undefined' ? globalThis : this);
