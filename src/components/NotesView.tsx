import React, {useState} from 'react';
import {FileDown, Pin, Plus, Search, Trash2} from 'lucide-react';
import {exportMarkdownToPdf} from '../utils/docExport';
import {stripHindi} from '../utils/storage';
import type {SmartNote} from '../utils/types';

interface NotesViewProps {
  notes: SmartNote[];
  onChangeNotes: (notes: SmartNote[]) => void;
}

const FOLDERS: Array<'All' | SmartNote['folder']> = ['All', 'Personal', 'Study', 'Work', 'Ideas'];

export const NotesView: React.FC<NotesViewProps> = ({notes, onChangeNotes}) => {
  const [folder, setFolder] = useState<'All' | SmartNote['folder']>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id || null);

  const filtered = notes
    .filter((n) => (folder === 'All' ? true : n.folder === folder))
    .filter((n) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);

  const active = notes.find((n) => n.id === selectedId) || filtered[0] || null;

  const createNote = () => {
    const newNote: SmartNote = {
      id: `note_${Date.now()}`,
      title: 'Untitled Note',
      content: '',
      folder: folder === 'All' ? 'Personal' : folder,
      pinned: false,
      updatedAt: Date.now(),
    };
    onChangeNotes([newNote, ...notes]);
    setSelectedId(newNote.id);
  };

  const updateActive = (patch: Partial<SmartNote>) => {
    if (!active) return;
    onChangeNotes(
      notes.map((n) => (n.id === active.id ? {...n, ...patch, updatedAt: Date.now()} : n)),
    );
  };

  const deleteNote = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    onChangeNotes(next);
    if (selectedId === id) setSelectedId(next[0]?.id || null);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{color: 'var(--th-text)'}}>
              Smart Notes
            </h1>
            <p className="text-sm mt-0.5" style={{color: 'var(--th-muted)'}}>
              Fast offline notes organized by folder with instant PDF export.
            </p>
          </div>
          <button
            onClick={createNote}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
          >
            <Plus className="w-4 h-4" />
            New Note
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FOLDERS.map((f) => (
            <button
              key={f}
              onClick={() => setFolder(f)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: folder === f ? 'var(--th-accent)' : 'var(--th-surface-strong)',
                color: folder === f ? 'var(--th-on-accent)' : 'var(--th-text)',
              }}
            >
              {f}
            </button>
          ))}
          <div className="relative flex-1 min-w-[180px] max-w-xs ml-auto">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{color: 'var(--th-muted)'}} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border outline-none"
              style={{backgroundColor: 'var(--th-input-bg)', borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {/* Note List */}
          <div className="space-y-2 md:col-span-1">
            {filtered.length === 0 ? (
              <div className="rounded-2xl border p-6 text-center text-xs" style={{borderColor: 'var(--th-border)', color: 'var(--th-muted)'}}>
                No notes here yet.
              </div>
            ) : (
              filtered.map((n) => {
                const isSel = active?.id === n.id;
                return (
                  <button
                    key={n.id}
                    onClick={() => setSelectedId(n.id)}
                    className="w-full text-left rounded-xl border p-3 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isSel ? 'var(--th-accent-soft)' : 'var(--th-surface)',
                      borderColor: isSel ? 'var(--th-accent)' : 'var(--th-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate" style={{color: 'var(--th-text)'}}>
                        {n.title || 'Untitled Note'}
                      </span>
                      {n.pinned && <Pin className="w-3 h-3 shrink-0" style={{color: 'var(--th-accent-text)'}} />}
                    </div>
                    <p className="text-[11px] line-clamp-2 mt-1" style={{color: 'var(--th-muted)'}}>
                      {n.content || 'Empty note...'}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Note Editor */}
          <div className="md:col-span-2">
            {active ? (
              <div
                className="rounded-2xl border p-4 sm:p-5 space-y-3"
                style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={active.title}
                    onChange={(e) => updateActive({title: stripHindi(e.target.value)})}
                    className="flex-1 min-w-[160px] bg-transparent text-lg font-bold outline-none"
                    style={{color: 'var(--th-text)'}}
                    placeholder="Note title..."
                  />
                  <select
                    value={active.folder}
                    onChange={(e) => updateActive({folder: e.target.value as SmartNote['folder']})}
                    className="rounded-lg px-2.5 py-1 text-xs border outline-none cursor-pointer"
                    style={{backgroundColor: 'var(--th-input-bg)', borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
                  >
                    {FOLDERS.filter((f) => f !== 'All').map((f) => (
                      <option key={f} value={f} style={{color: '#0f172a', backgroundColor: '#ffffff'}}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => updateActive({pinned: !active.pinned})}
                    className="p-2 rounded-lg border cursor-pointer"
                    style={{
                      borderColor: active.pinned ? 'var(--th-accent)' : 'var(--th-border)',
                      color: active.pinned ? 'var(--th-accent-text)' : 'var(--th-muted)',
                    }}
                    title="Pin note"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => exportMarkdownToPdf(active.title || 'Note', active.content)}
                    className="p-2 rounded-lg border cursor-pointer"
                    style={{borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
                    title="Export PDF"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteNote(active.id)}
                    className="p-2 rounded-lg border cursor-pointer"
                    style={{borderColor: 'var(--th-border)', color: 'var(--th-badge-bad)'}}
                    title="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <textarea
                  rows={14}
                  value={active.content}
                  onChange={(e) => updateActive({content: stripHindi(e.target.value)})}
                  placeholder="Write your thoughts here..."
                  className="w-full rounded-xl p-3 text-sm border outline-none resize-y leading-relaxed"
                  style={{
                    backgroundColor: 'var(--th-input-bg)',
                    borderColor: 'var(--th-border)',
                    color: 'var(--th-text)',
                  }}
                />
              </div>
            ) : (
              <div className="rounded-2xl border p-12 text-center text-sm" style={{borderColor: 'var(--th-border)', color: 'var(--th-muted)'}}>
                Select or create a note to begin writing.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
