import { useState } from 'react';
import { 
  MousePointer2, Pen, Eraser, Square, Circle, 
  Type, Undo, Redo, Trash2, Download, X 
} from 'lucide-react';
import { clsx } from 'clsx';

export default function WhiteboardToolbar({ onClose }) {
  const [activeTool, setActiveTool] = useState('pen');
  const [activeColor, setActiveColor] = useState('#8b5cf6'); // Default primary

  const tools = [
    { id: 'select', icon: MousePointer2, label: 'Select' },
    { id: 'pen', icon: Pen, label: 'Draw' },
    { id: 'eraser', icon: Eraser, label: 'Eraser' },
    { id: 'rect', icon: Square, label: 'Rectangle' },
    { id: 'circle', icon: Circle, label: 'Circle' },
    { id: 'text', icon: Type, label: 'Text' },
  ];

  const colors = ['#ffffff', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6'];

  return (
    <div className="absolute left-4 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-4 animate-fadeInLeft">
      
      {/* Main Tools Container */}
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface/90 p-2 shadow-2xl backdrop-blur-xl">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            title={tool.label}
            className={clsx(
              "flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200",
              activeTool === tool.id 
                ? "bg-primary text-white shadow-md shadow-primary/20" 
                : "text-muted hover:bg-surface2 hover:text-text"
            )}
          >
            <tool.icon className="h-5 w-5" />
          </button>
        ))}

        <div className="mx-2 my-1 h-px bg-border" /> {/* Divider */}

        {/* Action Buttons */}
        <button title="Undo" className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface2 hover:text-text">
          <Undo className="h-5 w-5" />
        </button>
        <button title="Redo" className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface2 hover:text-text">
          <Redo className="h-5 w-5" />
        </button>
      </div>

      {/* Color Picker (Only show if a drawing tool is active) */}
      {['pen', 'rect', 'circle', 'text'].includes(activeTool) && (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface/90 p-2 shadow-xl backdrop-blur-xl animate-fadeIn">
          {colors.map((color) => (
            <button
              key={color}
              onClick={() => setActiveColor(color)}
              className={clsx(
                "h-6 w-6 rounded-full border-2 transition-transform hover:scale-110",
                activeColor === color ? "border-text scale-110" : "border-transparent"
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      )}

      {/* Bottom Actions (Clear / Export / Close) */}
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface/90 p-2 shadow-xl backdrop-blur-xl">
        <button title="Clear Board" className="flex h-10 w-10 items-center justify-center rounded-xl text-red-500 transition-colors hover:bg-red-500/10">
          <Trash2 className="h-5 w-5" />
        </button>
        <button title="Export Image" className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface2 hover:text-text">
          <Download className="h-5 w-5" />
        </button>
        <div className="mx-2 my-1 h-px bg-border" />
        <button onClick={onClose} title="Close Whiteboard" className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500 transition-colors hover:bg-red-500 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}