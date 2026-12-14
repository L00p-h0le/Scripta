import { createNote, normalizeStationery, noteTitle, type Note } from './document';

const NOTES = 'notes';
const META = 'library';

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function completed(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Save interrupted'));
  });
}

export function openLibrary(): Promise<IDBDatabase> {
  const request = indexedDB.open('scripta', 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(NOTES, { keyPath: 'id' });
    request.result.createObjectStore(META);
  };
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      request.onsuccess = () => request.result.close();
      reject(new Error('The notes library is open in another tab'));
    };
  });
}

export async function loadLibrary(db: IDBDatabase, seed: Note) {
  const transaction = db.transaction([NOTES, META], 'readwrite');
  const done = completed(transaction);
  const notesStore = transaction.objectStore(NOTES);
  const meta = transaction.objectStore(META);
  const [notes, savedId] = await Promise.all([
    result<Note[]>(notesStore.getAll()), result<string | undefined>(meta.get('active')),
  ]).catch(async (error) => { await done.catch(() => {}); throw error; });
  if (notes.length === 0) {
    const first = { ...seed, revision: 1 };
    notesStore.put(first);
    meta.put(first.id, 'active');
    notes.push(first);
  }
  await done;
  // Notes saved by an earlier version may hold settings that have since been renamed or retired.
  const current = notes.map((note) => ({ ...note, stationery: normalizeStationery(note.stationery) }));
  return { notes: current, activeId: current.find((note) => note.id === savedId)?.id ?? current[0].id };
}

export function nextSavedNote(note: Note, current?: Note): Note {
  if ((current?.revision ?? 0) === note.revision) return { ...note, revision: note.revision + 1 };
  const copy = createNote(note.stationery);
  return { ...copy, title: `${noteTitle(note)} (conflict copy)`, runs: note.runs, revision: 1 };
}

export async function saveNote(db: IDBDatabase, note: Note) {
  const transaction = db.transaction(NOTES, 'readwrite');
  const done = completed(transaction);
  const store = transaction.objectStore(NOTES);
  const current = await result<Note | undefined>(store.get(note.id)).catch(async (error) => {
    await done.catch(() => {});
    throw error;
  });
  const saved = nextSavedNote(note, current);
  store.put(saved);
  await done;
  return { saved, current };
}

export function saveActiveNote(db: IDBDatabase, id: string) {
  const transaction = db.transaction(META, 'readwrite');
  transaction.objectStore(META).put(id, 'active');
  return completed(transaction);
}
