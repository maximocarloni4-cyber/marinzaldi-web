import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createListStore, resolveItems } from '../assets/js/core/store.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

test('add agrega una vez y persiste', () => {
  const storage = fakeStorage();
  const s = createListStore('k', { storage });
  assert.equal(s.add(5), 'added');
  assert.equal(s.add(5), 'exists');
  assert.deepEqual(s.get(), [5]);
  assert.equal(storage.data.k, '[5]');
  assert.deepEqual(createListStore('k', { storage }).get(), [5]);
});

test('respeta el máximo', () => {
  const s = createListStore('c', { max: 3, storage: fakeStorage() });
  [1, 2, 3].forEach((id) => s.add(id));
  assert.equal(s.add(4), 'full');
  assert.equal(s.toggle(4), 'full');
  assert.deepEqual(s.get(), [1, 2, 3]);
});

test('toggle agrega y quita', () => {
  const s = createListStore('t', { storage: fakeStorage() });
  assert.equal(s.toggle(1), 'added');
  assert.equal(s.has(1), true);
  assert.equal(s.toggle(1), 'removed');
  assert.equal(s.has(1), false);
});

test('JSON corrupto o no-arreglo arranca vacío', () => {
  assert.deepEqual(createListStore('k', { storage: fakeStorage({ k: '{oops' }) }).get(), []);
  assert.deepEqual(createListStore('k', { storage: fakeStorage({ k: '{"a":1}' }) }).get(), []);
  assert.deepEqual(createListStore('k', { storage: fakeStorage({ k: '[1,"x",2]' }) }).get(), [1, 2]);
});

test('storage que lanza funciona en memoria', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const s = createListStore('k', { storage: broken });
  assert.equal(s.add(7), 'added');
  assert.deepEqual(s.get(), [7]);
});

test('subscribe notifica y se desuscribe', () => {
  const s = createListStore('k', { storage: fakeStorage() });
  const seen = [];
  const off = s.subscribe((ids) => seen.push(ids));
  s.add(1);
  off();
  s.add(2);
  assert.deepEqual(seen, [[1]]);
});

test('remove y clear', () => {
  const s = createListStore('k', { storage: fakeStorage() });
  s.add(1); s.add(2); s.remove(1);
  assert.deepEqual(s.get(), [2]);
  s.clear();
  assert.deepEqual(s.get(), []);
});

test('resolveItems mantiene orden y descarta inexistentes', () => {
  assert.deepEqual(resolveItems([3, 99, 1], [{ id: 1 }, { id: 3 }]).map((p) => p.id), [3, 1]);
});

test('dos pestañas con la misma lista no se pisan', () => {
  const storage = fakeStorage();
  const a = createListStore('k', { storage });
  const b = createListStore('k', { storage });
  a.add(1);
  b.add(2);
  assert.deepEqual(JSON.parse(storage.data.k), [1, 2]);
  b.remove(1);
  a.add(3);
  assert.deepEqual(JSON.parse(storage.data.k), [2, 3]);
});

test('sync relee el almacenamiento y avisa a los suscriptores', () => {
  const storage = fakeStorage();
  const a = createListStore('k', { storage });
  let seen = null;
  a.subscribe((ids) => { seen = ids; });
  storage.setItem('k', '[7]');
  a.sync();
  assert.deepEqual(a.get(), [7]);
  assert.deepEqual(seen, [7]);
});
