(function (root) {
  'use strict';

  const STORAGE_KEY = 'kriptolab_history_v1';
  const MAX_ENTRIES = 50;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function save(entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function add(entry) {
    const entries = load();
    entries.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      ...entry,
    });
    save(entries);
    return entries;
  }

  function clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    return [];
  }

  root.HistoryStore = { load, add, clear };
})(typeof globalThis !== 'undefined' ? globalThis : this);
