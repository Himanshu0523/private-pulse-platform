import { useState } from 'react';
import { FileText, X, Download, Check } from 'lucide-react';

export default function NotesDrawer({ isOpen, onClose, roomCode }) {
  const [isShared, setIsShared] = useState(true);
  const [notes, setNotes] = useState(() => {
    if (!roomCode) return '';
    return localStorage.getItem(`notes_shared_${roomCode}`) || '';
  });
  const [saved, setSaved] = useState(false);

  // Switch between shared and private tab
  const handleToggleShared = (shared) => {
    setIsShared(shared);
    if (roomCode) {
      const key = shared ? `notes_shared_${roomCode}` : `notes_personal_${roomCode}`;
      setNotes(localStorage.getItem(key) || '');
    }
  };

  // Auto-save on change
  const handleChange = (e) => {
    const val = e.target.value;
    setNotes(val);
    if (roomCode) {
      const key = isShared ? `notes_shared_${roomCode}` : `notes_personal_${roomCode}`;
      localStorage.setItem(key, val);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const handleExport = () => {
    const blob = new Blob([notes], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meeting-notes-${roomCode || 'session'}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-0 bottom-0 w-80 sm:w-96 bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col z-50 text-white animate-fadeInRight">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400">
            <FileText className="w-4 h-4" />
          </div>
          <h3 className="font-semibold text-sm">Meeting Notes</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Selector */}
      <div className="flex items-center gap-2 px-4 pt-3">
        <button
          onClick={() => handleToggleShared(true)}
          className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
            isShared
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
          }`}
        >
          Shared Room Notes
        </button>
        <button
          onClick={() => handleToggleShared(false)}
          className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
            !isShared
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
          }`}
        >
          Private Notes
        </button>
      </div>

      {/* Editor */}
      <div className="flex-1 p-4 flex flex-col">
        <textarea
          value={notes}
          onChange={handleChange}
          className="flex-1 w-full p-3.5 bg-slate-800/80 border border-slate-700/80 rounded-2xl resize-none text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 leading-relaxed font-sans"
          placeholder={
            isShared
              ? 'Collaborative meeting agenda, action items, decisions...'
              : 'Your personal private notes (not visible to others)...'
          }
        />
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-800 flex justify-between items-center bg-slate-900/50">
        <span className="text-xs text-slate-500 flex items-center gap-1.5">
          {saved ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Saved</span>
            </>
          ) : (
            'Auto-saved locally'
          )}
        </span>
        <button
          onClick={handleExport}
          disabled={!notes.trim()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 disabled:opacity-40 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-indigo-400" />
          <span>Export .txt</span>
        </button>
      </div>
    </div>
  );
}