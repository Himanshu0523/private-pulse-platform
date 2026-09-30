import { useState } from 'react';
import {
  Pencil,
  Highlighter,
  Eraser,
  Square,
  Circle,
  Type,
  ArrowRight,
  RotateCcw,
  RotateCw,
  Trash2,
  Download,
} from 'lucide-react';

const COLORS = [
  '#6366f1', // Indigo
  '#ef4444', // Red
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#3b82f6', // Blue
  '#ffffff', // White
];

export default function AnnotationToolbar({
  activeTool = 'pencil',
  activeColor = '#6366f1',
  strokeWidth = 3,
  onToolChange,
  onColorChange,
  onWidthChange,
  onUndo,
  onRedo,
  onClear,
  onExport,
}) {
  const [currentTool, setCurrentTool] = useState(activeTool);
  const [currentColor, setCurrentColor] = useState(activeColor);
  const [width, setWidth] = useState(strokeWidth);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const selectTool = (tool) => {
    setCurrentTool(tool);
    if (onToolChange) onToolChange(tool);
  };

  const selectColor = (col) => {
    setCurrentColor(col);
    if (onColorChange) onColorChange(col);
    setShowColorPicker(false);
  };

  const selectWidth = (w) => {
    setWidth(w);
    if (onWidthChange) onWidthChange(w);
  };

  return (
    <div className="absolute top-4 left-4 z-50 flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-2 text-slate-200 shadow-2xl backdrop-blur-xl animate-fadeIn">
      {/* Primary Drawing Tools */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => selectTool('pencil')}
          className={`p-2 rounded-xl transition-all ${
            currentTool === 'pencil' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
          title="Pencil / Draw"
        >
          <Pencil className="h-4 w-4" />
        </button>

        <button
          onClick={() => selectTool('highlighter')}
          className={`p-2 rounded-xl transition-all ${
            currentTool === 'highlighter' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
          title="Highlighter"
        >
          <Highlighter className="h-4 w-4 text-amber-400" />
        </button>

        <button
          onClick={() => selectTool('text')}
          className={`p-2 rounded-xl transition-all ${
            currentTool === 'text' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
          title="Add Text"
        >
          <Type className="h-4 w-4" />
        </button>

        <button
          onClick={() => selectTool('arrow')}
          className={`p-2 rounded-xl transition-all ${
            currentTool === 'arrow' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
          title="Arrow Tool"
        >
          <ArrowRight className="h-4 w-4" />
        </button>

        <button
          onClick={() => selectTool('rectangle')}
          className={`p-2 rounded-xl transition-all ${
            currentTool === 'rectangle' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
          title="Rectangle Shape"
        >
          <Square className="h-4 w-4" />
        </button>

        <button
          onClick={() => selectTool('circle')}
          className={`p-2 rounded-xl transition-all ${
            currentTool === 'circle' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
          title="Circle Shape"
        >
          <Circle className="h-4 w-4" />
        </button>

        <button
          onClick={() => selectTool('eraser')}
          className={`p-2 rounded-xl transition-all ${
            currentTool === 'eraser' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
          title="Eraser"
        >
          <Eraser className="h-4 w-4 text-rose-400" />
        </button>
      </div>

      <div className="h-5 w-px bg-slate-800 mx-1" />

      {/* Color Picker Swatch */}
      <div className="relative">
        <button
          onClick={() => setShowColorPicker(!showColorPicker)}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-700 p-0.5 shadow transition-transform hover:scale-110"
          title="Change Color"
        >
          <span className="h-full w-full rounded-full" style={{ backgroundColor: currentColor }} />
        </button>

        {showColorPicker && (
          <div className="absolute top-10 left-0 z-50 flex flex-wrap gap-1.5 rounded-xl border border-slate-700 bg-slate-900 p-2.5 shadow-2xl w-36 backdrop-blur-xl">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => selectColor(c)}
                className={`h-6 w-6 rounded-full border transition-transform hover:scale-125 ${
                  currentColor === c ? 'border-white scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Stroke Width Selector */}
      <div className="flex items-center gap-1">
        {[2, 4, 8].map((w) => (
          <button
            key={w}
            onClick={() => selectWidth(w)}
            className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-mono ${
              width === w ? 'bg-slate-800 text-indigo-400 font-bold border border-indigo-500/40' : 'text-slate-400 hover:text-white'
            }`}
            title={`Stroke ${w}px`}
          >
            {w}
          </button>
        ))}
      </div>

      <div className="h-5 w-px bg-slate-800 mx-1" />

      {/* History & Canvas Operations */}
      <div className="flex items-center gap-1">
        {onUndo && (
          <button onClick={onUndo} className="p-2 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white" title="Undo">
            <RotateCcw className="h-4 w-4" />
          </button>
        )}
        {onRedo && (
          <button onClick={onRedo} className="p-2 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white" title="Redo">
            <RotateCw className="h-4 w-4" />
          </button>
        )}
        {onClear && (
          <button onClick={onClear} className="p-2 rounded-xl text-slate-400 hover:bg-rose-500/20 hover:text-rose-400" title="Clear Canvas">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        {onExport && (
          <button onClick={onExport} className="p-2 rounded-xl text-slate-400 hover:bg-indigo-600/20 hover:text-indigo-400" title="Export Image">
            <Download className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}