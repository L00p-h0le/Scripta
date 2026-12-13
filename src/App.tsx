import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, Download, Redo2, SlidersHorizontal, Undo2 } from 'lucide-react';
import type { NoteEditorHandle } from './components/NoteEditor';
import { NotepadStage, type NotepadStageHandle } from './components/NotepadStage';
import { NotesSidebar } from './components/NotesSidebar';
import { StudioSettingsPanel } from './components/StudioSettingsPanel';
import { downloadPng, downloadReplay, downloadText, replayFormat } from './engine/downloads';
import { DEFAULT_TITLE, noteText } from './notes/document';
import { useNotes } from './notes/useNotes';

const WIDE_DESK = '(min-width: 1280px)';

export default function App() {
  const library = useNotes();
  const note = library.activeNote;
  const text = note ? noteText(note.runs) : '';
  const stage = useRef<NotepadStageHandle>(null);
  const editor = useRef<NoteEditorHandle>(null);
  const topbar = useRef<HTMLElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const studioDrawer = useRef<HTMLDialogElement>(null);
  const exportMenu = useRef<HTMLDetailsElement>(null);
  const recording = useRef<AbortController | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [view, setView] = useState<'paper' | 'text'>('paper');
  const [wideDesk, setWideDesk] = useState(() => window.matchMedia(WIDE_DESK).matches);
  const [settingsOpen, setSettingsOpen] = useState(wideDesk);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [exportStatus, setExportStatus] = useState('');
  const [exportingImage, setExportingImage] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia(WIDE_DESK);
    const resizeDesk = () => {
      drawer.current?.close();
      studioDrawer.current?.close();
      setDrawerOpen(false);
      setWideDesk(desktop.matches);
      setSettingsOpen(desktop.matches);
    };
    desktop.addEventListener('change', resizeDesk);
    return () => {
      desktop.removeEventListener('change', resizeDesk);
      recording.current?.abort();
    };
  }, []);

  function toggleStudio() {
    if (wideDesk) setSettingsOpen((open) => !open);
    else if (studioDrawer.current?.open) studioDrawer.current.close();
    else {
      studioDrawer.current?.showModal();
      setSettingsOpen(true);
    }
  }

  function newNote() {
    library.create();
    setView('paper');
    drawer.current?.close();
    requestAnimationFrame(() => {
      titleInput.current?.focus();
      titleInput.current?.select();
    });
  }

  const studio = note && <StudioSettingsPanel {...note.stationery}
    onInkChange={(inkId) => library.setStationery({ inkId })}
    onPaperStyleChange={(paperStyle) => library.setStationery({ paperStyle })}
    soundEnabled={soundEnabled} onToggleSound={() => setSoundEnabled((enabled) => !enabled)}
    onPenModelChange={(penModel) => library.setStationery({ penModel })}
    onFontChange={(fontId) => library.setStationery({ fontId })}
    onWritingStyleChange={(writingStyle) => library.setStationery({ writingStyle })}
    onMotionSpeedChange={(motionSpeed) => library.setStationery({ motionSpeed })}
    onNibChange={(nibWeight) => library.setStationery({ nibWeight })}
    onApplyPreset={({ penModel, fontId, writingStyle, inkId, nibWeight, paperStyle, motionSpeed }) => {
      library.setStationery({ penModel, fontId, writingStyle, inkId, nibWeight, paperStyle, motionSpeed });
    }} onClose={toggleStudio} />;

  function selectNote(id: string) {
    if (note?.id !== id) {
      library.select(id);
      setView('paper');
    }
    drawer.current?.close();
  }

  function history(direction: 'undo' | 'redo') {
    const selection = editor.current?.selection() ?? { start: 0, end: 0 };
    const next = library.moveHistory(direction, selection);
    if (next) editor.current?.select(next);
  }

  function clear() {
    if (!note || !text) return;
    library.editText(note.id, '', { start: 0, end: 0 }, editor.current?.selection());
    editor.current?.focus();
  }

  async function exportFile(kind: 'png' | 'txt' | 'clip') {
    if (!note) return;
    const width = stage.current?.paperWidth() ?? 760;
    setExportStatus('');
    if (kind === 'clip') {
      const svg = stage.current?.penArtwork();
      if (recording.current || !svg || !text.trim()) return;
      const controller = new AbortController();
      recording.current = controller;
      setProgress(0);
      try {
        await downloadReplay(note, width, svg, controller.signal, setProgress);
        setExportStatus('Replay clip downloaded.');
      } catch (error) {
        setExportStatus(controller.signal.aborted ? 'Recording canceled.' : error instanceof Error ? error.message : 'The clip could not be recorded.');
      } finally {
        setProgress(null);
        recording.current = null;
      }
      return;
    }

    try {
      if (kind === 'png') {
        setExportingImage(true);
        await downloadPng(note, width);
      } else downloadText(note);
      setExportStatus(kind === 'png' ? 'PNG downloaded.' : 'Text downloaded.');
    } catch {
      setExportStatus('The download failed. Try again.');
    } finally {
      setExportingImage(false);
    }
  }

  return (
    <div className="desk-surface min-h-dvh">
      <header ref={topbar} className="scripta-topbar">
        <div className="topbar-inner">
          <div className="flex items-center gap-2 sm:gap-3">
            <button className="desk-button xl:hidden" type="button" aria-haspopup="dialog" aria-expanded={drawerOpen}
              disabled={!note} onClick={() => { drawer.current?.showModal(); setDrawerOpen(true); }}>
              <BookOpen size={16} aria-hidden="true" /> Notes
            </button>
            <a href="#note-title" className="font-display text-[22px] font-semibold tracking-tight text-[#14171F]"
              onClick={(event) => { if (titleInput.current) { event.preventDefault(); titleInput.current.focus(); } }}>Scripta</a>
          </div>

          <nav aria-label="Notepad actions" className="topbar-actions">
            <button className="desk-text-button" type="button" disabled={!note} onClick={() => {
              setView('paper'); stage.current?.playDemo();
            }}>Demo</button>
            <button className="desk-text-button" type="button" disabled={!text} onClick={() => {
              setView('paper'); stage.current?.replay();
            }}>Replay</button>
            <button className="desk-text-button" type="button" disabled={!text} onClick={clear}>Clear</button>
            <button className="desk-button min-h-8 text-xs" type="button" disabled={!note} aria-expanded={settingsOpen}
              aria-haspopup={wideDesk ? undefined : 'dialog'} aria-controls="writing-studio" onClick={toggleStudio}>
              <SlidersHorizontal size={15} aria-hidden="true" /> Studio
            </button>
          </nav>

          <details ref={exportMenu} className="export-menu" onKeyDown={(event) => {
            if (event.key === 'Escape' && exportMenu.current?.open) {
              exportMenu.current.open = false;
              exportMenu.current.querySelector('summary')?.focus();
            }
          }}>
            <summary className="desk-button desk-button-primary"><Download size={15} aria-hidden="true" /> Export <ChevronDown size={14} aria-hidden="true" className="hidden min-[360px]:block" /></summary>
            <div className="export-menu-panel">
              <button className="export-option" type="button" disabled={!note || exportingImage} onClick={() => void exportFile('png')}>
                {exportingImage ? 'Preparing PNG…' : 'Download PNG'}
              </button>
              <button className="export-option" type="button" disabled={!note} onClick={() => void exportFile('txt')}>Download text</button>
              <button className="export-option" type="button" disabled={!text.trim() || progress !== null || !replayFormat()}
                onClick={() => void exportFile('clip')}>Download replay clip</button>
              {!replayFormat() && <p className="export-message">Replay recording is unavailable in this browser.</p>}
              {progress !== null && <div className="export-message flex items-center justify-between gap-2">
                <span role="status">Recording {progress}%</span>
                <button className="desk-text-button" type="button" onClick={() => recording.current?.abort()}>Cancel</button>
              </div>}
              {exportStatus && <p className="export-message" role="status">{exportStatus}</p>}
            </div>
          </details>
        </div>
      </header>

      {!note ? <main className="mx-auto max-w-3xl px-4 py-8" role="status">Opening your notes…</main> : (
        <main className="writing-workspace">
          <div className="desktop-notes hidden xl:block">
            <NotesSidebar notes={library.notes} active={note.id} onCreate={newNote} onSelect={selectNote} />
          </div>
          <dialog ref={drawer} aria-label="Notes drawer" className="notes-drawer" onClose={() => setDrawerOpen(false)}>
            <NotesSidebar notes={library.notes} active={note.id} onCreate={newNote} onSelect={selectNote} onClose={() => drawer.current?.close()} />
          </dialog>

          <div className="desk-content min-w-0">
            <div className="note-heading">
              <label className="block min-w-0 flex-1">
                <span className="sr-only">Note title</span>
                <input id="note-title" ref={titleInput} value={note.title} maxLength={120}
                  className="note-title" placeholder={DEFAULT_TITLE} onChange={(event) => library.rename(event.currentTarget.value)} />
              </label>
              <div className="save-status" role="status">
                {library.status === 'error' ? <>
                  <span className="text-[#9C2C35]">Unable to save</span>
                  <button type="button" className="desk-text-button" onClick={() => void library.retry()}>Retry</button>
                </> : library.status === 'saved' ? 'Saved on this device' : 'Saving…'}
              </div>
            </div>
            {library.conflict && <p role="status" className="mb-3 text-sm text-[#526075]">A note changed in another tab. Your edits were saved as a separate copy.</p>}
            <div className="editor-toolbar">
              <div className="view-toggle" role="group" aria-label="Note view">
                <button type="button" aria-pressed={view === 'paper'} onClick={() => {
                  setView('paper'); editor.current?.focus();
                }}>Paper</button>
                <button type="button" aria-pressed={view === 'text'} onClick={() => setView('text')}>Text</button>
              </div>
              <div className="flex gap-1" role="group" aria-label="Edit history">
                <button type="button" className="desk-icon-button" aria-label="Undo" title="Undo" disabled={!library.canUndo} onClick={() => history('undo')}><Undo2 size={17} /></button>
                <button type="button" className="desk-icon-button" aria-label="Redo" title="Redo" disabled={!library.canRedo} onClick={() => history('redo')}><Redo2 size={17} /></button>
              </div>
            </div>
            <NotepadStage key={note.id} ref={stage} note={note} visible={view === 'paper'} soundEnabled={soundEnabled} topbarRef={topbar}
              editorRef={editor} onEdit={(value, selection, previous) => library.editText(note.id, value, selection, previous)} onHistory={history} />
          </div>
          {wideDesk ? <div id="writing-studio" className="studio-slot min-w-0" hidden={!settingsOpen}>
            {settingsOpen && studio}
          </div> : <dialog id="writing-studio" ref={studioDrawer} aria-label="Writing Studio drawer"
            className="studio-drawer" onClose={() => setSettingsOpen(false)}>
            {studio}
          </dialog>}
        </main>
      )}
    </div>
  );
}
