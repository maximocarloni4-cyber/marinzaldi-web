// Listas persistentes (consulta, favoritos, comparador) en localStorage.
// Si el almacenamiento falla o tiene datos corruptos, la lista funciona en memoria.

function safeStorage(storage) {
  try {
    const s = storage ?? globalThis.localStorage;
    if (!s) return null;
    s.getItem('__mz_probe__');
    return s;
  } catch {
    return null;
  }
}

function readIds(storage, key) {
  try {
    const parsed = JSON.parse(storage?.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((n) => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

export function createListStore(key, { max = Infinity, storage } = {}) {
  const store = safeStorage(storage);
  let ids = readIds(store, key);
  const listeners = new Set();

  const commit = () => {
    try { store?.setItem(key, JSON.stringify(ids)); } catch { /* memoria */ }
    for (const fn of listeners) fn([...ids]);
  };

  const api = {
    get: () => [...ids],
    has: (id) => ids.includes(id),
    add(id) {
      if (ids.includes(id)) return 'exists';
      if (ids.length >= max) return 'full';
      ids = [...ids, id];
      commit();
      return 'added';
    },
    remove(id) {
      if (!ids.includes(id)) return;
      ids = ids.filter((x) => x !== id);
      commit();
    },
    toggle(id) {
      if (ids.includes(id)) { api.remove(id); return 'removed'; }
      return api.add(id);
    },
    clear() { ids = []; commit(); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
}

export function resolveItems(ids, products) {
  const byId = new Map(products.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}
