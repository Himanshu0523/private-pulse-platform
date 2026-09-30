import { useState } from 'react';
import { LayoutGrid, User, Presentation, Layers, Check } from 'lucide-react';

const LAYOUTS = [
  { id: 'Gallery', name: 'Gallery View', icon: LayoutGrid, description: 'Equal grid of all video feeds' },
  { id: 'Speaker', name: 'Active Speaker', icon: User, description: 'Focus on currently speaking participant' },
  { id: 'Presentation', name: 'Presentation Mode', icon: Presentation, description: 'Large screen share with filmstrip thumbnails' },
  { id: 'Spotlight', name: 'Host Spotlight', icon: Layers, hostOnly: true, description: 'Pin main host video for all attendees' },
];

export default function LayoutSwitcher({
  currentLayout = 'Gallery',
  onLayoutChange,
  isHost = false,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (layoutId) => {
    if (onLayoutChange) onLayoutChange(layoutId);
    setIsOpen(false);
  };

  const activeObj = LAYOUTS.find((l) => l.id === currentLayout) || LAYOUTS[0];
  const ActiveIcon = activeObj.icon;

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 backdrop-blur-md transition-all hover:bg-slate-700 hover:text-white shadow-md"
        title="Change Video Layout"
      >
        <ActiveIcon className="h-4 w-4 text-indigo-400" />
        <span className="hidden sm:inline">{activeObj.name}</span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 bottom-12 z-50 flex w-64 flex-col gap-1 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-1.5 text-xs text-slate-200 shadow-2xl backdrop-blur-2xl animate-scaleUp">
            <div className="border-b border-slate-800 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Video View Options
            </div>
            {LAYOUTS.map((layout) => {
              if (layout.hostOnly && !isHost) return null;
              const Icon = layout.icon;
              const isSelected = currentLayout === layout.id;

              return (
                <button
                  key={layout.id}
                  onClick={() => handleSelect(layout.id)}
                  className={`flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                    isSelected
                      ? 'bg-indigo-600/20 text-white border border-indigo-500/30'
                      : 'hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${isSelected ? 'text-indigo-400' : 'text-slate-400'}`} />
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-100">{layout.name}</span>
                      <span className="text-[10px] text-slate-400 leading-tight">{layout.description}</span>
                    </div>
                  </div>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-indigo-400 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}