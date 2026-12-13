import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { Selection } from '../notes/document';

export interface NoteEditorHandle {
  focus: () => void;
  selection: () => Selection;
  select: (selection: Selection) => void;
}

interface Props {
  value: string;
  onPaper: boolean;
  paperOffset: (clientX: number, clientY: number) => number;
  onPaperSelection: (selection: Selection | null) => void;
  onEdit: (value: string, selection: Selection, previous?: Selection) => void;
  onHistory: (direction: 'undo' | 'redo') => void;
}

const selectionOf = (input: HTMLTextAreaElement | null) => ({
  start: input?.selectionStart ?? 0, end: input?.selectionEnd ?? 0,
});

export const NoteEditor = forwardRef<NoteEditorHandle, Props>(function NoteEditor(
  { value, onPaper, paperOffset, onPaperSelection, onEdit, onHistory }, ref,
) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const composing = useRef(false);
  const before = useRef<Selection | undefined>(undefined);
  const compositionStart = useRef<Selection | undefined>(undefined);
  const dragAnchor = useRef<number | null>(null);
  const callbacks = useRef({ onEdit, onHistory, onPaperSelection });
  callbacks.current = { onEdit, onHistory, onPaperSelection };

  function selectTo(element: HTMLTextAreaElement, anchor: number, offset: number) {
    element.setSelectionRange(Math.min(anchor, offset), Math.max(anchor, offset), offset < anchor ? 'backward' : 'forward');
    onPaperSelection(selectionOf(element));
  }

  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus(),
    selection: () => selectionOf(input.current),
    select: (selection) => requestAnimationFrame(() => {
      const element = input.current;
      if (!element) return;
      element.setSelectionRange(selection.start, selection.end);
      if (element === document.activeElement) callbacks.current.onPaperSelection(selectionOf(element));
    }),
  }), []);

  useEffect(() => {
    const element = input.current;
    const capture = (event: InputEvent) => {
      before.current = selectionOf(element);
      if ((event.inputType === 'historyUndo' || event.inputType === 'historyRedo') && event.cancelable) {
        event.preventDefault();
        callbacks.current.onHistory(event.inputType === 'historyUndo' ? 'undo' : 'redo');
      }
    };
    element?.addEventListener('beforeinput', capture);
    return () => element?.removeEventListener('beforeinput', capture);
  }, []);

  return (
      <textarea ref={input} value={draft ?? value} rows={15} dir="auto" aria-label="Note text"
        className={onPaper ? 'paper-input' : 'note-editor'}
        spellCheck={!onPaper} placeholder={onPaper ? undefined : 'Write your note…'}
        onFocus={(event) => onPaperSelection(selectionOf(event.currentTarget))}
        onBlur={() => { dragAnchor.current = null; onPaperSelection(null); }}
        onSelect={(event) => onPaperSelection(selectionOf(event.currentTarget))}
        onPointerDown={(event) => {
          if (!onPaper || event.pointerType !== 'mouse' || event.button !== 0) return;
          const element = event.currentTarget;
          const offset = paperOffset(event.clientX, event.clientY);
          const anchor = event.shiftKey ? (element.selectionDirection === 'backward' ? element.selectionEnd : element.selectionStart) : offset;
          event.preventDefault();
          element.focus({ preventScroll: true });
          element.setPointerCapture(event.pointerId);
          dragAnchor.current = anchor;
          selectTo(element, anchor, offset);
        }}
        onPointerMove={(event) => {
          if (!onPaper || dragAnchor.current === null) return;
          selectTo(event.currentTarget, dragAnchor.current, paperOffset(event.clientX, event.clientY));
        }}
        onPointerUp={() => { dragAnchor.current = null; }}
        onLostPointerCapture={() => { dragAnchor.current = null; }}
        onClick={(event) => {
          const pointer = event.nativeEvent as PointerEvent;
          if (!onPaper || pointer.pointerType !== 'touch') return;
          const offset = paperOffset(event.clientX, event.clientY);
          selectTo(event.currentTarget, offset, offset);
        }}
        onCompositionStart={(event) => {
          composing.current = true;
          compositionStart.current = selectionOf(event.currentTarget);
          setDraft(event.currentTarget.value);
        }}
        onCompositionEnd={(event) => {
          composing.current = false;
          setDraft(null);
          callbacks.current.onEdit(event.currentTarget.value, selectionOf(event.currentTarget), compositionStart.current);
          before.current = undefined;
        }}
        onChange={(event) => {
          if (composing.current) setDraft(event.currentTarget.value);
          else callbacks.current.onEdit(event.currentTarget.value, selectionOf(event.currentTarget), before.current);
          onPaperSelection(selectionOf(event.currentTarget));
          before.current = undefined;
        }}
        onKeyDown={(event) => {
          if (composing.current || event.nativeEvent.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
          const key = event.key.toLowerCase();
          if (key !== 'z' && key !== 'y') return;
          event.preventDefault();
          callbacks.current.onHistory(key === 'y' || event.shiftKey ? 'redo' : 'undo');
        }} />
  );
});
