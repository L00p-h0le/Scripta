import { useEffect, useRef, useState } from 'react';
import { createNote, legacyNote, noteText, replaceInkRuns, textReplacement, type Note, type Selection, type Stationery } from './document';
import { loadLibrary, openLibrary, saveActiveNote, saveNote } from './library';

interface EditState { runs: Note['runs']; selection: Selection }
interface History { undo: EditState[]; redo: EditState[] }
type SaveStatus = 'loading' | 'saving' | 'saved' | 'error';

export function useNotes() {
  const [seed] = useState(() => {
    try { return legacyNote(window.localStorage); } catch { return createNote(); }
  });
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeId, setActiveId] = useState(seed.id);
  const [status, setStatus] = useState<SaveStatus>('loading');
  const [conflict, setConflict] = useState(false);
  const notesRef = useRef<Note[]>([]);
  const activeRef = useRef(seed.id);
  const db = useRef<IDBDatabase | null>(null);
  const pending = useRef(new Map<string, Note>());
  const revisions = useRef(new Map<string, number>());
  const selectionDirty = useRef(false);
  const saving = useRef(false);
  const connecting = useRef(false);
  const mounted = useRef(false);
  const histories = useRef(new Map<string, History>());

  function publish(next: Note[]) {
    notesRef.current = next;
    setNotes(next);
  }

  function activate(id: string) {
    activeRef.current = id;
    setActiveId(id);
    selectionDirty.current = true;
    void flush();
  }

  async function flush() {
    const connection = db.current;
    if (!connection || saving.current) return;
    saving.current = true;
    setStatus('saving');
    try {
      while (mounted.current && (pending.current.size || selectionDirty.current)) {
        const entry = pending.current.entries().next().value;
        if (!entry) {
          const id = activeRef.current;
          await saveActiveNote(connection, id);
          selectionDirty.current = activeRef.current !== id;
          continue;
        }
        const [id, snapshot] = entry;
        const revision = revisions.current.get(id) ?? snapshot.revision;
        const { saved, current } = await saveNote(connection, { ...snapshot, revision });
        if (!mounted.current) return;
        revisions.current.set(saved.id, saved.revision);
        const newer = pending.current.get(id);
        if (newer === snapshot) pending.current.delete(id);
        if (saved.id !== id) {
          const copy = newer && newer !== snapshot ? { ...newer, id: saved.id, title: saved.title } : saved;
          pending.current.delete(id);
          if (copy !== saved) pending.current.set(copy.id, copy);
          const history = histories.current.get(id);
          if (history) {
            histories.current.set(copy.id, history);
            histories.current.delete(id);
          }
          publish([...notesRef.current.filter((note) => note.id !== id), ...(current ? [current] : []), copy]);
          if (current) revisions.current.set(id, current.revision);
          if (activeRef.current === id) activate(copy.id);
          setConflict(true);
        }
      }
      if (mounted.current) setStatus('saved');
    } catch {
      if (mounted.current) setStatus('error');
    } finally {
      saving.current = false;
    }
  }

  async function connect() {
    if (connecting.current || saving.current) return;
    connecting.current = true;
    db.current?.close();
    db.current = null;
    let connection: IDBDatabase | undefined;
    try {
      connection = await openLibrary();
      const library = await loadLibrary(connection, seed);
      if (!mounted.current) {
        connection.close();
        return;
      }
      db.current = connection;
      const opening = notesRef.current.length === 0;
      const merged = new Map(library.notes.map((note) => [note.id, note]));
      for (const note of library.notes) {
        if (!pending.current.has(note.id) || note.id === seed.id && !revisions.current.has(note.id)) {
          revisions.current.set(note.id, note.revision);
        }
      }
      for (const note of pending.current.values()) merged.set(note.id, note);
      publish([...merged.values()]);
      if (opening || !merged.has(activeRef.current)) {
        activeRef.current = library.activeId;
        setActiveId(library.activeId);
      }
      await flush();
    } catch {
      connection?.close();
      if (!mounted.current) return;
      if (notesRef.current.length === 0) publish([seed]);
      setStatus('error');
    } finally {
      connecting.current = false;
    }
  }

  useEffect(() => {
    mounted.current = true;
    void connect();
    const protectUnsaved = (event: BeforeUnloadEvent) => {
      if (pending.current.size) event.preventDefault();
    };
    window.addEventListener('beforeunload', protectUnsaved);
    return () => {
      mounted.current = false;
      window.removeEventListener('beforeunload', protectUnsaved);
      db.current?.close();
    };
  }, []);

  function put(note: Note) {
    const existing = notesRef.current.findIndex(({ id }) => id === note.id);
    const next = [...notesRef.current];
    if (existing < 0) next.push(note);
    else next[existing] = note;
    pending.current.set(note.id, note);
    publish(next);
    void flush();
  }

  const currentNote = () => notesRef.current.find(({ id }) => id === activeRef.current);
  const activeNote = notes.find(({ id }) => id === activeId);

  function historyFor(id: string) {
    let history = histories.current.get(id);
    if (!history) {
      history = { undo: [], redo: [] };
      histories.current.set(id, history);
    }
    return history;
  }

  function editText(id: string, value: string, selection: Selection, previousSelection?: Selection) {
    const note = currentNote();
    if (note?.id !== id) return;
    const before = noteText(note.runs);
    if (before === value) return;
    const change = textReplacement(before, value, previousSelection, selection.start);
    const history = historyFor(id);
    history.undo.push({ runs: note.runs, selection: previousSelection ?? { start: change.start, end: change.end } });
    if (history.undo.length > 100) history.undo.shift();
    history.redo = [];
    put({ ...note, updatedAt: Date.now(), runs: replaceInkRuns(note.runs, change.start, change.end, change.text, note.stationery.inkId) });
  }

  function moveHistory(direction: 'undo' | 'redo', selection: Selection) {
    const note = currentNote();
    if (!note) return;
    const history = historyFor(note.id);
    const previous = history[direction].pop();
    if (!previous) return;
    history[direction === 'undo' ? 'redo' : 'undo'].push({ runs: note.runs, selection });
    put({ ...note, updatedAt: Date.now(), runs: previous.runs });
    return previous.selection;
  }

  const history = activeNote && histories.current.get(activeNote.id);
  return {
    notes, activeNote, status, conflict, retry: connect, select: activate,
    canUndo: Boolean(history?.undo.length), canRedo: Boolean(history?.redo.length), editText, moveHistory,
    create() {
      const note = createNote(currentNote()?.stationery);
      put(note);
      activate(note.id);
    },
    rename(title: string) {
      const note = currentNote();
      if (note && note.title !== title) put({ ...note, title, updatedAt: Date.now() });
    },
    setStationery(settings: Partial<Stationery>) {
      const note = currentNote();
      if (note) put({ ...note, stationery: { ...note.stationery, ...settings }, updatedAt: Date.now() });
    },
  };
}
