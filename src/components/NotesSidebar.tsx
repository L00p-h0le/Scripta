import { FileText, Plus, X } from 'lucide-react';
import { noteTitle, type Note } from '../notes/document';

interface Props { notes: Note[]; active: string; onCreate: () => void; onSelect: (id: string) => void; onClose?: () => void }

export function NotesSidebar({ notes, active, onCreate, onSelect, onClose }: Props) {
  const sorted = [...notes].sort((left, right) => right.updatedAt - left.updatedAt || right.createdAt - left.createdAt);
  return (
    <aside aria-label="Notes" className="notes-sidebar">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <h2 className="font-display text-lg font-medium text-[#14171F]">Notes</h2>
        {onClose && <button type="button" className="desk-icon-button" onClick={onClose} aria-label="Close notes"><X size={17} /></button>}
      </div>
      <div className="px-3 pb-3">
        <button type="button" onClick={onCreate} className="desk-button w-full justify-center"><Plus size={16} aria-hidden="true" />New note</button>
      </div>
      <ul className="notes-list" aria-label="Saved notes">
        {sorted.map((note) => (
          <li key={note.id}>
            <button type="button" aria-current={note.id === active ? 'true' : undefined} onClick={() => onSelect(note.id)} className="note-list-item">
              <FileText size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate font-medium">{noteTitle(note)}</span>
                {note.runs.length > 0 && <span className="block truncate text-xs text-[#526075]">
                  {note.runs[0].text.trim().slice(0, 90)}
                </span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
