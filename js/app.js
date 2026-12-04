(function (root) {
  'use strict';

  const U = root.CryptoUtils;
  const Vigenere = root.VigenereCipher;
  const AutoKey = root.AutoKeyVigenereCipher;
  const Extended = root.ExtendedVigenereCipher;
  const Playfair = root.PlayfairCipher;
  const Affine = root.AffineCipher;
  const Hill = root.HillCipher;
  const Visualizer = root.CipherVisualizer;
  const HistoryStore = root.HistoryStore;

  const ALGO_META = {
    vigenere: {
      title: 'Vigenere Cipher Standard',
      domain: '26 Huruf Alfabet (A–Z)',
      domainTone: 'blue',
      type: 'Substitusi Polialfabetik',
      desc: 'Menggeser setiap huruf plainteks menggunakan kunci kata yang diulang secara siklis pada alfabet 26 huruf (mod 26).',
      encFormula: 'Cᵢ = (Pᵢ + Kᵢ mod m) mod 26',
      decFormula: 'Pᵢ = (Cᵢ - Kᵢ mod m) mod 26',
      note: 'Angka, spasi, dan tanda baca otomatis dibuang dari plainteks dan cipherteks.',
      keyHint: 'Panjang kunci bebas (huruf A–Z)',
      sampleText: 'Project Akhir Mata Kuliah Kriptografi 2026!',
      sampleKey: 'INFORMATIKA',
    },
    autokey: {
      title: 'Auto-Key Vigenere Cipher',
      domain: '26 Huruf Alfabet (A–Z)',
      domainTone: 'blue',
      type: 'Varian Vigenere Polialfabetik',
      desc: 'Menyambungkan huruf-huruf plainteks setelah kunci awal sebagai aliran kunci agar tidak terjadi pengulangan periodik.',
      encFormula: 'K = K_awal || P,  Cᵢ = (Pᵢ + Kᵢ) mod 26',
      decFormula: 'Pᵢ = (Cᵢ - Kᵢ) mod 26  (Kᵢ memakai P sebelumnya)',
      note: 'Karakter non-alfabet dibuang; dekripsi merekonstruksi kunci otomatis secara berurutan.',
      keyHint: 'Kunci awal bebas (huruf A–Z)',
      sampleText: 'negara penghasil minyak bumi 2026',
      sampleKey: 'INDONESIA',
    },
    extended: {
      title: 'Extended Vigenere Cipher',
      domain: '256 Karakter ASCII / Byte',
      domainTone: 'emerald',
      type: 'Substitusi Byte-Level (0–255)',
      desc: 'Beroperasi pada seluruh 256 nilai byte ASCII sehingga mempertahankan angka, spasi, tanda baca, serta mendukung enkripsi/dekripsi file biner sembarang.',
      encFormula: 'Cᵢ = (Bᵢ + Kᵢ mod m) mod 256',
      decFormula: 'Bᵢ = (Cᵢ - Kᵢ mod m) mod 256',
      note: 'Semua byte dipertahankan tanpa pembuangan karakter; tersedia Hex Dump, Base64, dan unduhan biner.',
      keyHint: 'Panjang kunci bebas (karakter ASCII / UTF-8 atau Hex)',
      sampleText: 'Project Akhir MK Kriptografi 2026 — Mendukung 256 ASCII & File Biner!',
      sampleKey: 'KunciRahasia256!',
    },
    playfair: {
      title: 'Playfair Cipher',
      domain: '26 Huruf Alfabet (A–Z, I=J)',
      domainTone: 'blue',
      type: 'Substitusi Digraf Matriks 5×5',
      desc: 'Mengenkripsi pasangan dua huruf (digraf) menggunakan bujur sangkar kunci 5×5 dengan menggabungkan huruf J ke dalam I.',
      encFormula: 'Sebaris → kanan · Sekolom → bawah · Lain → tukar kolom',
      decFormula: 'Sebaris → kiri · Sekolom → atas · Lain → tukar kolom',
      note: 'Huruf J dipetakan ke I; pasangan kembar disisipi X (atau Q untuk XX); panjang ganjil diberi padding X.',
      keyHint: 'Kunci kata panjang bebas (huruf A–Z)',
      sampleText: 'Jalan Ganesha Sepuluh Bandung 40132',
      sampleKey: 'JALAN GANESHA',
    },
    affine: {
      title: 'Affine Cipher',
      domain: '26 Huruf Alfabet (A–Z)',
      domainTone: 'blue',
      type: 'Transformasi Linear Mod 26',
      desc: 'Memetakan setiap huruf x melalui fungsi linear (a·x + b) mod 26 dengan syarat nilai pengali a relatif prima terhadap 26.',
      encFormula: 'E(x) = (a·x + b) mod 26',
      decFormula: 'D(y) = a^-1 · (y - b) mod 26',
      note: 'Nilai a harus memiliki gcd(a, 26) = 1; nilai b dapat berupa bilangan bulat berapa pun.',
      keyHint: 'a relatif prima dengan 26, b bebas',
      sampleText: 'Kriptografi Klasik Affine Cipher 2026',
      sampleA: '5',
      sampleB: '8',
    },
    hill: {
      title: 'Hill Cipher',
      domain: '26 Huruf Alfabet (A–Z)',
      domainTone: 'blue',
      type: 'Transformasi Matriks n×n Mod 26',
      desc: 'Mengalikan blok vektor huruf berukuran n dengan matriks kunci n×n modulo 26. Matriks kunci harus invertible terhadap modulo 26.',
      encFormula: 'C = K · P mod 26',
      decFormula: 'P = K^-1 · C mod 26',
      note: 'Panjang plainteks bukan kelipatan n diberi padding huruf X di akhir.',
      keyHint: 'Matriks n×n invertible (gcd(det(K), 26) = 1)',
      sampleText: 'KRIPTOGRAFI KLASIK',
      sampleMatrix3: [
        [6, 24, 1],
        [13, 16, 10],
        [20, 17, 15],
      ],
      sampleMatrix2: [
        [3, 3],
        [2, 5],
      ],
    },
  };

  const state = {
    algo: 'vigenere',
    mode: 'encrypt',
    source: 'text', // 'text' | 'file'
    extInFormat: 'utf8', // 'utf8' | 'hex' | 'base64' | 'latin1'
    extKeyFormat: 'text', // 'text' | 'hex'
    extOutTab: 'hexdump', // 'hexdump' | 'base64' | 'hex' | 'text'
    hillMode: 'matrix', // 'matrix' | 'text'
    hillSize: 3,
    hillMatrix: [
      [6, 24, 1],
      [13, 16, 10],
      [20, 17, 15],
    ],
    uploadedFile: null, // { name, size, type, bytes: Uint8Array }
    lastResult: null,
  };

  const dom = {};

  function cacheDom() {
    const ids = [
      'mobileMenuBtn', 'sidebar', 'sidebarBackdrop', 'historyBadge',
      'algoDomainBadge', 'algoTypeBadge', 'algoTitle', 'algoDesc',
      'loadSampleBtn', 'toggleInfoBtn', 'quickFormulaDrawer',
      'quickEncryptFormula', 'quickDecryptFormula', 'quickFormulaNote',
      'modeSegment', 'sourceSegment', 'textInputPane', 'fileInputPane',
      'messageInputLabel', 'inputCounter', 'alphaCounter', 'extInputFormatWrap',
      'messageInput', 'dropZone', 'fileInput', 'fileModeHint', 'filePreviewCard',
      'fileNameDisplay', 'fileMetaDisplay', 'fileContentPreview', 'clearFileBtn', 'keyConstraintHint',
      'keyStringGroup', 'extKeyFormatWrap', 'stringKeyInput', 'keyLengthBadge',
      'keyAffineGroup', 'affineAInput', 'affineBInput', 'affinePresetsList', 'affineLiveStatus',
      'keyHillGroup', 'hillModePills', 'hillSizeSelect', 'hillRandomBtn',
      'hillTextWrap', 'hillTextKeyInput', 'hillMatrixEditor', 'hillLiveStatus', 'hillAutoFixBtn',
      'errorBanner', 'errorText', 'processBtn', 'processBtnLabel', 'resetBtn',
      'resultStatusBadge', 'swapBtn', 'copyBtn', 'downloadBtn',
      'normalizedSummaryBox', 'normalizedInputPreview', 'strippedInfoRow',
      'standardOutputWrap', 'outputTextarea', 'extendedOutputWrap', 'extendedOutputPre',
      'visualizerSubtitle', 'visualizerBody',
      'frequencySection', 'entropyBadge', 'frequencyBody',
      'historyTableBody', 'exportHistoryBtn', 'clearHistoryBtn', 'toastContainer',
    ];
    for (const id of ids) {
      dom[id] = document.getElementById(id);
    }
  }

  function showToast(message) {
    while (dom.toastContainer.firstChild) {
      dom.toastContainer.firstChild.remove();
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => {
      if (!toast.isConnected) return;
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 220);
    }, 1800);
  }

  function showError(message) {
    dom.errorText.textContent = message;
    dom.errorBanner.classList.remove('hidden');
  }

  function clearError() {
    dom.errorText.textContent = '';
    dom.errorBanner.classList.add('hidden');
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove('open');
    dom.sidebarBackdrop.classList.remove('open');
  }

  function switchView(viewName) {
    document.querySelectorAll('.view-tab').forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.view-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `view-${viewName}`);
    });
  }

  function updateCounters() {
    const text = dom.messageInput.value || '';
    if (state.algo === 'extended') {
      const byteLen = U.textToUtf8Bytes(text).length;
      dom.inputCounter.textContent = `${text.length} karakter`;
      dom.alphaCounter.textContent = `${byteLen} byte UTF-8`;
    } else {
      const alphaCount = U.sanitizeAlpha(text).length;
      dom.inputCounter.textContent = `${text.length} karakter`;
      dom.alphaCounter.textContent = `${alphaCount} huruf A–Z`;
    }

    const keyStr = dom.stringKeyInput.value || '';
    if (state.algo === 'extended') {
      dom.keyLengthBadge.textContent =
        state.extKeyFormat === 'hex'
          ? `${keyStr.replace(/\s+/g, '').length / 2 || 0} byte`
          : `${U.textToUtf8Bytes(keyStr).length} byte`;
    } else {
      dom.keyLengthBadge.textContent = `${U.sanitizeAlpha(keyStr).length} huruf A–Z`;
    }
  }

  function updateAffineLiveStatus() {
    const rawA = dom.affineAInput.value.trim();
    const aNum = /^-?\d+$/.test(rawA) ? Number(BigInt(rawA) % 26n) : NaN;
    const aMod = Number.isNaN(aNum) ? NaN : U.mod(aNum, 26);
    const inv = Number.isNaN(aMod) ? null : U.modInverse(aMod, 26);

    dom.affinePresetsList.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.a) === aMod);
    });

    if (inv === null) {
      dom.affineLiveStatus.className = 'status-inline status-bad';
      dom.affineLiveStatus.textContent = Number.isNaN(aMod)
        ? 'Masukkan bilangan bulat untuk nilai a.'
        : `gcd(${aMod}, 26) ≠ 1 · Nilai a tidak memiliki invers mod 26.`;
    } else {
      dom.affineLiveStatus.className = 'status-inline status-ok';
      dom.affineLiveStatus.innerHTML = `gcd(${aMod}, 26) = 1 · Invers a<sup>-1</sup> mod 26 = ${inv}`;
    }
  }

  function renderAffinePresets() {
    dom.affinePresetsList.innerHTML = '';
    for (const aVal of Affine.VALID_A_MOD26) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-chip';
      btn.dataset.a = String(aVal);
      btn.textContent = String(aVal);
      btn.addEventListener('click', () => {
        dom.affineAInput.value = String(aVal);
        updateAffineLiveStatus();
      });
      dom.affinePresetsList.appendChild(btn);
    }
  }

  function getActiveHillMatrix() {
    if (state.hillMode === 'text') {
      const { matrix } = Hill.keyTextToMatrix(dom.hillTextKeyInput.value, state.hillSize);
      return matrix;
    }
    return state.hillMatrix;
  }

  function renderHillMatrixGrid() {
    const n = state.hillSize;
    dom.hillMatrixEditor.style.gridTemplateColumns = `repeat(${n}, minmax(48px, 1fr))`;
    dom.hillMatrixEditor.innerHTML = '';

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'hill-cell-input';
        inp.value = String(state.hillMatrix[r]?.[c] ?? (r === c ? 1 : 0));
        inp.setAttribute('aria-label', `Baris ${r + 1} Kolom ${c + 1}`);
        inp.addEventListener('input', () => {
          const val = parseInt(inp.value, 10);
          state.hillMatrix[r][c] = Number.isNaN(val) ? 0 : val;
          updateHillLiveStatus();
        });
        dom.hillMatrixEditor.appendChild(inp);
      }
    }
  }

  function updateHillLiveStatus() {
    try {
      const mat = getActiveHillMatrix();
      const info = Hill.invertMatrixMod26(mat);
      if (info.valid) {
        dom.hillLiveStatus.className = 'status-inline status-ok';
        dom.hillLiveStatus.innerHTML = `det(K) = ${info.det} ≡ ${info.detMod} mod 26 · Invers valid (det<sup>-1</sup> = ${info.detInv})`;
        dom.hillAutoFixBtn.classList.add('hidden');
      } else {
        dom.hillLiveStatus.className = 'status-inline status-bad';
        dom.hillLiveStatus.textContent = `det(K) = ${info.det} ≡ ${info.detMod} mod 26 · Tidak memiliki invers mod 26`;
        dom.hillAutoFixBtn.classList.remove('hidden');
      }
    } catch (err) {
      dom.hillLiveStatus.className = 'status-inline status-bad';
      dom.hillLiveStatus.textContent = err.message;
      dom.hillAutoFixBtn.classList.add('hidden');
    }
  }

  function syncHillSize(newSize) {
    state.hillSize = newSize;
    if (newSize === 2) {
      state.hillMatrix = [
        [3, 3],
        [2, 5],
      ];
      if (state.hillMode === 'text' && dom.hillTextKeyInput.value === 'GYBNQKURP') {
        dom.hillTextKeyInput.value = 'HILL';
      }
    } else if (newSize === 3) {
      state.hillMatrix = [
        [6, 24, 1],
        [13, 16, 10],
        [20, 17, 15],
      ];
      if (state.hillMode === 'text' && dom.hillTextKeyInput.value === 'HILL') {
        dom.hillTextKeyInput.value = 'GYBNQKURP';
      }
    } else {
      state.hillMatrix = Hill.generateRandomInvertibleMatrix(newSize);
    }
    dom.hillSizeSelect.value = String(newSize);
    renderHillMatrixGrid();
    updateHillLiveStatus();
  }

  function selectAlgorithm(algoId) {
    state.algo = algoId;
    const meta = ALGO_META[algoId];

    document.querySelectorAll('.algo-item').forEach((item) => {
      item.classList.toggle('active', item.dataset.algo === algoId);
    });

    const headerEl = document.querySelector('.algo-header');
    headerEl.classList.remove('algo-swap-animate');
    void headerEl.offsetWidth;
    headerEl.classList.add('algo-swap-animate');

    dom.algoTitle.textContent = meta.title;
    dom.algoDesc.textContent = meta.desc;
    dom.algoDomainBadge.textContent = meta.domain;
    dom.algoDomainBadge.className = `pill ${meta.domainTone === 'emerald' ? 'pill-emerald' : 'pill-blue'}`;
    dom.algoTypeBadge.textContent = meta.type;
    dom.quickEncryptFormula.textContent = meta.encFormula;
    dom.quickDecryptFormula.textContent = meta.decFormula;
    dom.quickFormulaNote.textContent = meta.note;
    dom.keyConstraintHint.textContent = meta.keyHint;

    const isExt = algoId === 'extended';
    const isAffine = algoId === 'affine';
    const isHill = algoId === 'hill';

    dom.extInputFormatWrap.classList.toggle('hidden', !isExt);
    dom.extKeyFormatWrap.classList.toggle('hidden', !isExt);
    dom.keyStringGroup.classList.toggle('hidden', isAffine || isHill);
    dom.keyAffineGroup.classList.toggle('hidden', !isAffine);
    dom.keyHillGroup.classList.toggle('hidden', !isHill);

    dom.standardOutputWrap.classList.toggle('hidden', isExt);
    dom.extendedOutputWrap.classList.toggle('hidden', !isExt);

    if (isExt) {
      dom.fileModeHint.textContent =
        'Extended Vigenere mendukung file biner sembarang (.png, .pdf, .zip, .bin) maupun teks penuh secara lossless (byte 0–255).';
    } else {
      dom.fileModeHint.textContent =
        'Untuk cipher 26 alfabet, file teks/dokumen dibaca dan disaring ke huruf A–Z (angka, spasi, tanda baca dibuang).';
    }

    if (isAffine) updateAffineLiveStatus();
    if (isHill) {
      renderHillMatrixGrid();
      updateHillLiveStatus();
    }
    if (state.uploadedFile) {
      updateFileSnippet();
    }

    clearError();
    resetOutputUI();
    updateCounters();
    closeMobileSidebar();
  }

  function setMode(mode) {
    state.mode = mode;
    dom.modeSegment.dataset.active = mode === 'encrypt' ? '0' : '1';
    dom.modeSegment.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    dom.messageInputLabel.textContent =
      mode === 'encrypt' ? 'Plainteks / Pesan Masukan' : 'Cipherteks Masukan';
    dom.processBtnLabel.textContent =
      mode === 'encrypt' ? 'Enkripsi Sekarang' : 'Dekripsi Sekarang';
  }

  function setSource(source) {
    state.source = source;
    dom.sourceSegment.dataset.active = source === 'text' ? '0' : '1';
    dom.sourceSegment.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.source === source);
    });
    dom.textInputPane.classList.toggle('active', source === 'text');
    dom.fileInputPane.classList.toggle('active', source === 'file');
    clearError();
  }

  function resetOutputUI() {
    state.lastResult = null;
    dom.outputTextarea.value = '';
    dom.extendedOutputPre.textContent = 'Hasil biner / ASCII 256 karakter akan ditampilkan di sini...';
    dom.normalizedSummaryBox.classList.add('hidden');
    dom.resultStatusBadge.textContent = 'Menunggu eksekusi';
    dom.resultStatusBadge.className = 'result-badge muted-badge';
    dom.swapBtn.disabled = true;
    dom.copyBtn.disabled = true;
    dom.downloadBtn.disabled = true;
    dom.frequencySection.classList.add('hidden');
    dom.frequencyBody.innerHTML = '';
    Visualizer.render(dom.visualizerBody, null);
  }

  function renderExtendedOutputView() {
    const res = state.lastResult;
    if (!res || res.algorithm !== 'extended') return;

    const bytes = res.outputBytes;
    if (state.extOutTab === 'hexdump') {
      dom.extendedOutputPre.textContent = U.formatHexDump(bytes);
    } else if (state.extOutTab === 'base64') {
      dom.extendedOutputPre.textContent = U.bytesToBase64(bytes);
    } else if (state.extOutTab === 'hex') {
      dom.extendedOutputPre.textContent = U.bytesToHex(bytes, ' ');
    } else {
      dom.extendedOutputPre.textContent =
        res.mode === 'decrypt' ? U.utf8BytesToText(bytes) : U.bytesToLatin1(bytes);
    }
  }

  function getExtendedInputBytes() {
    if (state.source === 'file') {
      if (!state.uploadedFile) {
        throw new Error('Pilih atau seret file terlebih dahulu.');
      }
      return state.uploadedFile.bytes;
    }

    const raw = dom.messageInput.value;
    if (!raw) {
      throw new Error('Pesan masukan tidak boleh kosong.');
    }

    if (state.extInFormat === 'utf8') return U.textToUtf8Bytes(raw);
    if (state.extInFormat === 'hex') return U.hexToBytes(raw);
    if (state.extInFormat === 'base64') return U.base64ToBytes(raw);
    return U.latin1ToBytes(raw);
  }

  function getAlphaInputText() {
    if (state.source === 'file') {
      if (!state.uploadedFile) {
        throw new Error('Pilih atau seret file terlebih dahulu.');
      }
      return U.utf8BytesToText(state.uploadedFile.bytes);
    }
    return dom.messageInput.value;
  }

  function summarizeKeyForHistory(result) {
    if (result.algorithm === 'affine') return `a=${result.aRaw}, b=${result.bRaw}`;
    if (result.algorithm === 'hill') return `Matriks ${result.size}×${result.size} (det=${result.detMod})`;
    if (result.algorithm === 'extended') return dom.stringKeyInput.value;
    return result.normalizedKey;
  }

  let processTimer = null;

  function handleProcess() {
    clearError();
    if (processTimer) clearTimeout(processTimer);

    dom.processBtn.classList.add('is-loading');
    dom.processBtn.disabled = true;
    const origLabel = state.mode === 'encrypt' ? 'Enkripsi Sekarang' : 'Dekripsi Sekarang';
    dom.processBtnLabel.textContent = 'Memproses...';

    processTimer = setTimeout(() => {
      processTimer = null;
      try {
        executeProcessCore();
      } finally {
        dom.processBtn.classList.remove('is-loading');
        dom.processBtn.disabled = false;
        dom.processBtnLabel.textContent = origLabel;
      }
    }, 140);
  }

  function executeProcessCore() {
    try {
      let result;
      if (state.algo === 'extended') {
        const bytes = getExtendedInputBytes();
        result = Extended.processBytes(bytes, dom.stringKeyInput.value, state.mode, state.extKeyFormat);
        result.sourceName = state.source === 'file' ? state.uploadedFile.name : null;
        state.lastResult = result;

        dom.normalizedSummaryBox.classList.add('hidden');
        renderExtendedOutputView();
        Visualizer.render(dom.visualizerBody, result);
      } else {
        const rawInput = getAlphaInputText();
        if (state.algo === 'vigenere') {
          result = Vigenere.process(rawInput, dom.stringKeyInput.value, state.mode);
        } else if (state.algo === 'autokey') {
          result = AutoKey.process(rawInput, dom.stringKeyInput.value, state.mode);
        } else if (state.algo === 'playfair') {
          result = Playfair.process(rawInput, dom.stringKeyInput.value, state.mode);
        } else if (state.algo === 'affine') {
          result = Affine.process(rawInput, dom.affineAInput.value, dom.affineBInput.value, state.mode);
        } else if (state.algo === 'hill') {
          const mat = getActiveHillMatrix();
          result = Hill.process(rawInput, mat, state.mode);
        }

        state.lastResult = result;
        dom.outputTextarea.value = result.output;

        // Show normalization proof (Spec 2)
        const rawAlphaCount = U.sanitizeAlpha(rawInput).length;
        const strippedCount = Math.max(0, rawInput.length - rawAlphaCount);
        dom.normalizedSummaryBox.classList.remove('hidden');
        dom.normalizedInputPreview.textContent =
          result.normalizedInput.length > 180
            ? `${result.normalizedInput.slice(0, 180)}… (${result.normalizedInput.length} huruf)`
            : result.normalizedInput;
        dom.strippedInfoRow.textContent =
          strippedCount > 0
            ? `${strippedCount} karakter non-alfabet (angka, spasi, tanda baca) dibuang sesuai aturan 26 huruf.`
            : 'Semua karakter masukan sudah berupa huruf alfabet A–Z.';

        Visualizer.render(dom.visualizerBody, result);
      }

      dom.frequencySection.classList.remove('hidden');
      Visualizer.renderFrequency(dom.frequencyBody, dom.entropyBadge, result);
      if (root.CyberEffects) {
        root.CyberEffects.triggerOutputSweep(document.querySelector('.output-card'));
      }

      dom.resultStatusBadge.textContent =
        state.mode === 'encrypt' ? 'Enkripsi berhasil' : 'Dekripsi berhasil';
      dom.resultStatusBadge.className = 'result-badge success-badge';
      dom.swapBtn.disabled = false;
      dom.copyBtn.disabled = false;
      dom.downloadBtn.disabled = false;

      // Record to History
      const inputPreview =
        state.algo === 'extended'
          ? state.source === 'file'
            ? `[File] ${state.uploadedFile.name} (${U.formatByteSize(state.uploadedFile.bytes.length)})`
            : dom.messageInput.value.slice(0, 48)
          : result.normalizedInput.slice(0, 48);

      const outputPreview =
        state.algo === 'extended'
          ? `Hex: ${U.bytesToHex(result.outputBytes.slice(0, 12))} (${result.outputBytes.length} B)`
          : result.output.slice(0, 48);

      const updated = HistoryStore.add({
        algoId: state.algo,
        algoName: ALGO_META[state.algo].title,
        mode: state.mode,
        keySummary: summarizeKeyForHistory(result),
        inputPreview,
        outputPreview,
        restorePayload:
          state.source === 'text' && dom.messageInput.value.length <= 4000
            ? {
                inputText: dom.messageInput.value,
                stringKey: dom.stringKeyInput.value,
                affineA: dom.affineAInput.value,
                affineB: dom.affineBInput.value,
                hillMode: state.hillMode,
                hillSize: state.hillSize,
                hillMatrix: state.hillMatrix,
                hillTextKey: dom.hillTextKeyInput.value,
                extInFormat: state.extInFormat,
                extKeyFormat: state.extKeyFormat,
              }
            : null,
      });
      renderHistory(updated);
    } catch (err) {
      showError(err.message || 'Terjadi kesalahan saat memproses data.');
    }
  }

  function handleSwap() {
    if (!state.lastResult) return;
    const nextMode = state.mode === 'encrypt' ? 'decrypt' : 'encrypt';
    const res = state.lastResult;

    if (res.algorithm === 'extended') {
      if (state.source === 'file') {
        const nextName =
          res.mode === 'encrypt'
            ? `${res.sourceName || 'data'}.enc`
            : (res.sourceName || 'data').replace(/\.enc$/i, '') || 'decrypted.bin';
        setAttachedFile(nextName, res.outputBytes, 'application/octet-stream');
      } else {
        setSource('text');
        if (nextMode === 'decrypt') {
          setExtInFormat('base64');
          dom.messageInput.value = U.bytesToBase64(res.outputBytes);
        } else {
          setExtInFormat('utf8');
          dom.messageInput.value = U.utf8BytesToText(res.outputBytes);
        }
      }
    } else {
      setSource('text');
      dom.messageInput.value = res.output;
    }

    setMode(nextMode);
    updateCounters();
    showToast(`Hasil dipindahkan ke input · Mode diubah ke ${nextMode === 'encrypt' ? 'Enkripsi' : 'Dekripsi'}.`);
  }

  async function handleCopy() {
    if (!state.lastResult) return;
    const textToCopy =
      state.lastResult.algorithm === 'extended'
        ? dom.extendedOutputPre.textContent
        : dom.outputTextarea.value;
    try {
      await navigator.clipboard.writeText(textToCopy);
      showToast('Hasil disalin ke clipboard.');
    } catch {
      showToast('Gagal menyalin otomatis. Silakan salin manual.');
    }
  }

  function handleDownload() {
    if (!state.lastResult) return;
    const res = state.lastResult;
    let blob;
    let filename;

    if (res.algorithm === 'extended') {
      blob = new Blob([res.outputBytes], { type: 'application/octet-stream' });
      if (res.sourceName) {
        filename =
          res.mode === 'encrypt'
            ? `${res.sourceName}.enc`
            : res.sourceName.endsWith('.enc')
            ? res.sourceName.slice(0, -4)
            : `decrypted_${res.sourceName}`;
      } else {
        filename = res.mode === 'encrypt' ? 'extended_vigenere.enc' : 'extended_vigenere_decrypted.bin';
      }
    } else {
      blob = new Blob([res.output], { type: 'text/plain;charset=utf-8' });
      filename = `${res.algorithm}_${res.mode}.txt`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Mengunduh ${filename}`);
  }

  function setExtInFormat(fmt) {
    state.extInFormat = fmt;
    dom.extInputFormatWrap.querySelectorAll('.mini-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.extIn === fmt);
    });
  }

  function updateFileSnippet() {
    if (!state.uploadedFile) {
      dom.fileContentPreview.textContent = '';
      return;
    }
    const bytes = state.uploadedFile.bytes;
    if (state.algo === 'extended') {
      const hexHead = U.bytesToHex(bytes.slice(0, 24), ' ');
      dom.fileContentPreview.textContent = `Pratinjau Byte (Hex): ${hexHead}${bytes.length > 24 ? ' …' : ''}`;
    } else {
      const decoded = U.utf8BytesToText(bytes);
      const alphaCount = U.sanitizeAlpha(decoded).length;
      const previewText = decoded.replace(/\s+/g, ' ').slice(0, 120);
      dom.fileContentPreview.textContent = `Pratinjau Teks (${alphaCount} huruf A–Z): ${previewText}${decoded.length > 120 ? '…' : ''}`;
    }
  }

  function setAttachedFile(name, bytes, type = 'application/octet-stream') {
    state.uploadedFile = { name, bytes, type, size: bytes.length };
    dom.fileNameDisplay.textContent = name;
    dom.fileMetaDisplay.textContent = `${U.formatByteSize(bytes.length)} · ${type || 'binary/octet-stream'}`;
    updateFileSnippet();
    dom.filePreviewCard.classList.remove('hidden');
  }

  function readFileObject(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result);
      setAttachedFile(file.name, bytes, file.type || 'application/octet-stream');
      clearError();
      showToast(`File "${file.name}" siap diproses.`);
    };
    reader.onerror = () => {
      showError('Gagal membaca file yang dipilih.');
    };
    reader.readAsArrayBuffer(file);
  }

  function loadSampleForCurrentAlgo() {
    const meta = ALGO_META[state.algo];
    setSource('text');
    setMode('encrypt');
    dom.messageInput.value = meta.sampleText;

    if (state.algo === 'affine') {
      dom.affineAInput.value = meta.sampleA;
      dom.affineBInput.value = meta.sampleB;
      updateAffineLiveStatus();
    } else if (state.algo === 'hill') {
      if (state.hillSize === 2) {
        state.hillMatrix = meta.sampleMatrix2.map((r) => [...r]);
        dom.hillTextKeyInput.value = 'HILL';
      } else {
        state.hillSize = 3;
        dom.hillSizeSelect.value = '3';
        state.hillMatrix = meta.sampleMatrix3.map((r) => [...r]);
        dom.hillTextKeyInput.value = 'GYBNQKURP';
      }
      renderHillMatrixGrid();
      updateHillLiveStatus();
    } else {
      if (state.algo === 'extended') {
        setExtInFormat('utf8');
        state.extKeyFormat = 'text';
        dom.extKeyFormatWrap.querySelectorAll('.mini-pill').forEach((b) => {
          b.classList.toggle('active', b.dataset.extKey === 'text');
        });
      }
      dom.stringKeyInput.value = meta.sampleKey;
    }

    updateCounters();
    handleProcess();
  }

  function renderHistory(entries) {
    dom.historyBadge.textContent = String(entries.length);
    dom.historyTableBody.innerHTML = '';

    if (entries.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 8;
      td.className = 'empty-cell';
      td.textContent = 'Belum ada riwayat proses. Jalankan enkripsi atau dekripsi pada Workbench.';
      tr.appendChild(td);
      dom.historyTableBody.appendChild(tr);
      return;
    }

    entries.forEach((entry, idx) => {
      const tr = document.createElement('tr');

      const cells = [
        String(idx + 1),
        entry.timestamp,
        entry.algoName,
        entry.mode === 'encrypt' ? 'Enkripsi' : 'Dekripsi',
        entry.keySummary,
        entry.inputPreview,
        entry.outputPreview,
      ];

      cells.forEach((val, colIdx) => {
        const td = document.createElement('td');
        if (colIdx >= 4) td.className = 'mono-cell';
        if (colIdx === 3) {
          const pill = document.createElement('span');
          pill.className = `pill ${entry.mode === 'encrypt' ? 'pill-blue' : 'pill-emerald'}`;
          pill.textContent = val;
          td.appendChild(pill);
        } else {
          td.textContent = val;
          if (colIdx >= 4) td.title = val;
        }
        tr.appendChild(td);
      });

      const actionTd = document.createElement('td');
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn-sm btn-outline';
      openBtn.textContent = entry.restorePayload ? 'Muat Ulang' : 'Buka';
      openBtn.addEventListener('click', () => {
        selectAlgorithm(entry.algoId);
        setMode(entry.mode);
        if (entry.restorePayload) {
          const p = entry.restorePayload;
          setSource('text');
          dom.messageInput.value = p.inputText || '';
          if (entry.algoId === 'affine') {
            dom.affineAInput.value = p.affineA;
            dom.affineBInput.value = p.affineB;
            updateAffineLiveStatus();
          } else if (entry.algoId === 'hill') {
            state.hillMode = p.hillMode || 'matrix';
            state.hillSize = p.hillSize || 3;
            if (Array.isArray(p.hillMatrix)) state.hillMatrix = p.hillMatrix;
            dom.hillSizeSelect.value = String(state.hillSize);
            dom.hillTextKeyInput.value = p.hillTextKey || '';
            dom.hillModePills.querySelectorAll('.mini-pill').forEach((b) => {
              b.classList.toggle('active', b.dataset.hillMode === state.hillMode);
            });
            dom.hillTextWrap.classList.toggle('hidden', state.hillMode !== 'text');
            dom.hillMatrixEditor.classList.toggle('hidden', state.hillMode === 'text');
            renderHillMatrixGrid();
            updateHillLiveStatus();
          } else {
            dom.stringKeyInput.value = p.stringKey || '';
            if (entry.algoId === 'extended') {
              setExtInFormat(p.extInFormat || 'utf8');
              state.extKeyFormat = p.extKeyFormat || 'text';
              dom.extKeyFormatWrap.querySelectorAll('.mini-pill').forEach((b) => {
                b.classList.toggle('active', b.dataset.extKey === state.extKeyFormat);
              });
            }
          }
          updateCounters();
          handleProcess();
        }
        switchView('workbench');
      });
      actionTd.appendChild(openBtn);
      tr.appendChild(actionTd);

      dom.historyTableBody.appendChild(tr);
    });
  }

  function bindEvents() {
    // Top view tabs
    document.querySelectorAll('.view-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Sidebar navigation
    document.querySelectorAll('.algo-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectAlgorithm(btn.dataset.algo);
        switchView('workbench');
      });
    });

    // Mobile drawer
    dom.mobileMenuBtn.addEventListener('click', () => {
      dom.sidebar.classList.toggle('open');
      dom.sidebarBackdrop.classList.toggle('open');
    });
    dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Quick formula accordion
    dom.toggleInfoBtn.addEventListener('click', () => {
      const isOpen = dom.quickFormulaDrawer.classList.toggle('open');
      dom.toggleInfoBtn.setAttribute('aria-expanded', String(isOpen));
      dom.quickFormulaDrawer.setAttribute('aria-hidden', String(!isOpen));
    });

    // Load sample
    dom.loadSampleBtn.addEventListener('click', loadSampleForCurrentAlgo);

    // Mode & source segmented controls
    dom.modeSegment.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });
    dom.sourceSegment.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setSource(btn.dataset.source));
    });

    // Extended format toggles
    dom.extInputFormatWrap.querySelectorAll('.mini-pill').forEach((btn) => {
      btn.addEventListener('click', () => setExtInFormat(btn.dataset.extIn));
    });

    dom.extKeyFormatWrap.querySelectorAll('.mini-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.extKeyFormat = btn.dataset.extKey;
        dom.extKeyFormatWrap.querySelectorAll('.mini-pill').forEach((b) => {
          b.classList.toggle('active', b.dataset.extKey === state.extKeyFormat);
        });
        updateCounters();
      });
    });

    document.querySelectorAll('.ext-out-tabs .mini-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.extOutTab = btn.dataset.extOut;
        document.querySelectorAll('.ext-out-tabs .mini-pill').forEach((b) => {
          b.classList.toggle('active', b.dataset.extOut === state.extOutTab);
        });
        renderExtendedOutputView();
      });
    });

    // Input & key live updates
    dom.messageInput.addEventListener('input', updateCounters);
    dom.stringKeyInput.addEventListener('input', updateCounters);
    dom.affineAInput.addEventListener('input', updateAffineLiveStatus);

    // Hill controls
    dom.hillModePills.querySelectorAll('.mini-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.hillMode = btn.dataset.hillMode;
        dom.hillModePills.querySelectorAll('.mini-pill').forEach((b) => {
          b.classList.toggle('active', b.dataset.hillMode === state.hillMode);
        });
        dom.hillTextWrap.classList.toggle('hidden', state.hillMode !== 'text');
        dom.hillMatrixEditor.classList.toggle('hidden', state.hillMode === 'text');
        updateHillLiveStatus();
      });
    });

    dom.hillSizeSelect.addEventListener('change', () => {
      syncHillSize(parseInt(dom.hillSizeSelect.value, 10));
    });

    dom.hillRandomBtn.addEventListener('click', () => {
      state.hillMatrix = Hill.generateRandomInvertibleMatrix(state.hillSize);
      if (state.hillMode === 'text') {
        const chars = state.hillMatrix.flat().map((n) => U.numToChar(n)).join('');
        dom.hillTextKeyInput.value = chars;
      }
      renderHillMatrixGrid();
      updateHillLiveStatus();
    });

    dom.hillTextKeyInput.addEventListener('input', updateHillLiveStatus);

    dom.hillAutoFixBtn.addEventListener('click', () => {
      const current = getActiveHillMatrix();
      const fixed = Hill.makeInvertible(current);
      state.hillMatrix = fixed;
      if (state.hillMode === 'text') {
        dom.hillTextKeyInput.value = fixed.flat().map((n) => U.numToChar(n)).join('');
      }
      renderHillMatrixGrid();
      updateHillLiveStatus();
      showToast('Matriks Hill disesuaikan agar invertible modulo 26.');
    });

    // File upload & Drag/Drop
    dom.dropZone.addEventListener('click', () => dom.fileInput.click());
    dom.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dom.fileInput.click();
      }
    });
    dom.fileInput.addEventListener('change', (e) => {
      if (e.target.files?.[0]) readFileObject(e.target.files[0]);
    });
    dom.dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dom.dropZone.classList.add('drag-over');
    });
    dom.dropZone.addEventListener('dragleave', () => {
      dom.dropZone.classList.remove('drag-over');
    });
    dom.dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dom.dropZone.classList.remove('drag-over');
      if (e.dataTransfer.files?.[0]) readFileObject(e.dataTransfer.files[0]);
    });
    dom.clearFileBtn.addEventListener('click', () => {
      state.uploadedFile = null;
      dom.fileInput.value = '';
      dom.filePreviewCard.classList.add('hidden');
    });

    // Main actions
    dom.processBtn.addEventListener('click', handleProcess);
    dom.resetBtn.addEventListener('click', () => {
      dom.messageInput.value = '';
      state.uploadedFile = null;
      dom.fileInput.value = '';
      dom.filePreviewCard.classList.add('hidden');
      clearError();
      resetOutputUI();
      updateCounters();
    });
    dom.swapBtn.addEventListener('click', handleSwap);
    dom.copyBtn.addEventListener('click', handleCopy);
    dom.downloadBtn.addEventListener('click', handleDownload);

    // History export & clear
    dom.exportHistoryBtn.addEventListener('click', () => {
      const entries = HistoryStore.load();
      if (entries.length === 0) {
        showToast('Belum ada riwayat untuk diekspor.');
        return;
      }
      const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['No', 'Waktu', 'Algoritma', 'Mode', 'Kunci', 'Input', 'Output'].join(',');
      const lines = entries.map((e, i) =>
        [
          i + 1,
          e.timestamp,
          e.algoName,
          e.mode === 'encrypt' ? 'Enkripsi' : 'Dekripsi',
          e.keySummary,
          e.inputPreview,
          e.outputPreview,
        ]
          .map(csvEscape)
          .join(',')
      );
      const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'riwayat_kriptolab.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Riwayat diekspor ke riwayat_kriptolab.csv');
    });

    dom.clearHistoryBtn.addEventListener('click', () => {
      const empty = HistoryStore.clear();
      renderHistory(empty);
      showToast('Riwayat proses dibersihkan.');
    });

    // Ctrl+Enter shortcut to execute
    dom.messageInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleProcess();
      }
    });
  }

  function startHeroTelemetry() {
    const container = document.getElementById('heroCipherMatrix');
    if (!container) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const frames = [
      [
        ['01001011', 'K → X'],
        ['MOD 26', 'E(x)'],
        ['0xFF', '256 ASCII'],
        ['det(K)', 'K<sup>-1</sup>'],
      ],
      [
        ['10110101', 'P → C'],
        ['5×5 GRID', 'DIGRAF'],
        ['gcd=1', 'a<sup>-1</sup>=21'],
        ['CYBERLAB', 'LOSSLESS'],
      ],
      [
        ['01100011', 'C → P'],
        ['AUTOKEY', 'STREAM'],
        ['0x9B E7', 'HEX DUMP'],
        ['K · P', 'MOD 26'],
      ],
    ];

    let idx = 0;
    setInterval(() => {
      idx = (idx + 1) % frames.length;
      const rows = container.querySelectorAll('.hero-matrix-row');
      frames[idx].forEach((pair, i) => {
        if (!rows[i]) return;
        const spans = rows[i].querySelectorAll('span');
        spans.forEach((sp) => {
          sp.style.opacity = '0.25';
        });
        setTimeout(() => {
          if (spans[0]) spans[0].textContent = pair[0];
          if (spans[1]) spans[1].innerHTML = pair[1];
          spans.forEach((sp) => {
            sp.style.opacity = '1';
          });
        }, 160);
      });
    }, 2600);
  }

  function init() {
    cacheDom();
    renderAffinePresets();
    renderHillMatrixGrid();
    updateAffineLiveStatus();
    updateHillLiveStatus();
    bindEvents();
    selectAlgorithm('vigenere');
    renderHistory(HistoryStore.load());
    startHeroTelemetry();
  }

  document.addEventListener('DOMContentLoaded', init);
})(typeof globalThis !== 'undefined' ? globalThis : this);
