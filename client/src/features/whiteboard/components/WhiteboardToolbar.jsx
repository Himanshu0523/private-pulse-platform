import { useState } from 'react';
import { useWhiteboardStore } from '../store/whiteboardStore';
import { useWhiteboard } from '../hooks/useWhiteboard';
import {
  Pencil,
  Minus,
  MoveRight,
  Square,
  Circle,
  Type,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Download,
  AlertTriangle,
} from 'lucide-react';

export default function WhiteboardToolbar({ roomId }) {
  const { tool, setTool, color, setColor, brushSize, setBrushSize, history } = useWhiteboardStore();
  const { sendUndo, sendRedo, sendClear } = useWhiteboard(roomId);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const tools = [
    { id: 'pencil', icon: Pencil, label: 'Pencil' },
    { id: 'line', icon: Minus, label: 'Line' },
    { id: 'arrow', icon: MoveRight, label: 'Arrow' },
    { id: 'rectangle', icon: Square, label: 'Rectangle' },
    { id: 'circle', icon: Circle, label: 'Circle' },
    { id: 'text', icon: Type, label: 'Text' },
    { id: 'eraser', icon: Eraser, label: 'Eraser' },
  ];

  const presetColors = [
    '#ffffff',
    '#94a3b8',
    '#818cf8',
    '#38bdf8',
    '#34d399',
    '#fbbf24',
    '#f43f5e',
    '#c084fc',
  ];

  const brushSizes = [
    { size: 2, label: 'Fine' },
    { size: 4, label: 'Medium' },
    { size: 8, label: 'Bold' },
    { size: 14, label: 'Heavy' },
  ];

  // Export canvas to PNG download
  const handleExport = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `whiteboard-${roomId || 'session'}-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const confirmClear = () => {
    sendClear();
    setShowClearConfirm(false);
  };

  return (
    <>
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center gap-1.5 p-2 bg-slate-900/90 border border-slate-700/70 rounded-2xl shadow-2xl backdrop-blur-xl text-white">
        {/* Drawing Tools */}
        <div className="flex items-center gap-1">
          {tools.map(({ id, icon: Icon, label }) => {
            const isActive = tool === id;
            return (
              <button
                key={id}
                onClick={() => setTool(id)}
                title={label}
                className={`p-2 rounded-xl transition-all duration-150 relative ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25 scale-105'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        <div className="w-px h-6 bg-slate-800 mx-1" />

        {/* Color Palette (hidden when eraser is active) */}
        {tool !== 'eraser' && (
          <div className="flex items-center gap-1">
            {presetColors.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-5 h-5 rounded-full transition-transform border ${
                  color.toLowerCase() === c.toLowerCase()
                    ? 'border-white scale-125 ring-2 ring-indigo-500/50'
                    : 'border-transparent hover:scale-110 opacity-80 hover:opacity-100'
                }`}
              />
            ))}

            {/* Native Color Picker */}
            <label className="relative flex items-center justify-center w-5 h-5 rounded-full overflow-hidden cursor-pointer border border-slate-600 hover:scale-110 transition-transform">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="opacity-0 absolute inset-0 cursor-pointer w-full h-full"
                title="Custom color"
              />
              <span
                className="w-full h-full"
                style={{
                  background:
                    'conic-gradient(from 180deg at 50% 50%, #ff0000 0deg, #ffff00 60deg, #00ff00 120deg, #00ffff 180deg, #0000ff 240deg, #ff00ff 300deg, #ff0000 360deg)',
                }}
              />
            </label>
          </div>
        )}

        <div className="w-px h-6 bg-slate-800 mx-1" />

        {/* Brush Size Selector */}
        <div className="flex items-center gap-1">
          {brushSizes.map(({ size, label }) => (
            <button
              key={size}
              onClick={() => setBrushSize(size)}
              title={`${label} (${size}px)`}
              className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${
                brushSize === size
                  ? 'bg-slate-700 text-white font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {size}px
            </button>
          ))}
        </div>

        <div className="w-px h-6 bg-slate-800 mx-1" />

        {/* Action Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={sendUndo}
            title="Undo (Ctrl+Z)"
            disabled={history.length === 0}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={sendRedo}
            title="Redo (Ctrl+Y)"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowClearConfirm(true)}
            title="Clear Canvas"
            disabled={history.length === 0}
            className="p-2 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleExport}
            title="Export as PNG"
            className="p-2 rounded-xl text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Clear Board Confirmation Dialog */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400 mb-3">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-lg font-semibold text-white">Clear Canvas</h3>
            </div>
            <p className="text-sm text-slate-300 mb-6">
              Are you sure you want to clear the entire whiteboard? This will reset the canvas for all collaborators in this room.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmClear}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 transition-all"
              >
                Clear Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}