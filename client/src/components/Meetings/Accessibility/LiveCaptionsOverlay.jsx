import { useState } from 'react';
import { Languages, Type, Volume2, Sparkles, X } from 'lucide-react';

const LANGUAGES = [
  { code: 'en-US', name: 'English (US)' },
  { code: 'es-ES', name: 'Spanish' },
  { code: 'fr-FR', name: 'French' },
  { code: 'de-DE', name: 'German' },
  { code: 'hi-IN', name: 'Hindi' },
  { code: 'ja-JP', name: 'Japanese' },
  { code: 'zh-CN', name: 'Mandarin' },
];

export default function LiveCaptionsOverlay({
  captions = null,
  visible = true,
  onClose,
}) {
  const [fontSize, setFontSize] = useState('md');
  const [language, setLanguage] = useState('en-US');
  const [showSettings, setShowSettings] = useState(false);

  if (!visible || !captions || !captions.text) return null;

  const fontClasses = {
    sm: 'text-xs py-2 px-4 max-w-xl',
    md: 'text-sm py-3 px-6 max-w-2xl',
    lg: 'text-base py-4 px-8 max-w-3xl font-medium',
  };

  return (
    <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 pointer-events-auto">
      {/* Settings Toolbar */}
      {showSettings && (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/95 px-4 py-2 text-xs text-slate-200 backdrop-blur-xl shadow-2xl animate-fadeIn">
          <div className="flex items-center gap-1">
            <Type className="h-3.5 w-3.5 text-indigo-400" />
            <span className="text-slate-400">Size:</span>
            {['sm', 'md', 'lg'].map((sz) => (
              <button
                key={sz}
                onClick={() => setFontSize(sz)}
                className={`px-2 py-0.5 rounded-md uppercase text-[10px] font-bold ${
                  fontSize === sz ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-800" />

          <div className="flex items-center gap-1.5">
            <Languages className="h-3.5 w-3.5 text-indigo-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-200 focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Main Subtitle Card */}
      <div
        className={`group relative flex items-center justify-between gap-4 rounded-3xl border border-slate-700/80 bg-slate-950/90 text-white backdrop-blur-2xl shadow-2xl transition-all duration-200 ${fontClasses[fontSize]}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 font-bold text-white text-xs shadow-md">
            {captions.speaker?.charAt(0) || 'S'}
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                <Volume2 className="h-3 w-3 animate-pulse" /> {captions.speaker || 'Speaker'}
              </span>
              {captions.timestamp && (
                <span className="text-[10px] text-slate-500">{captions.timestamp}</span>
              )}
            </div>
            <p className="text-slate-100 leading-relaxed font-normal">{captions.text}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => setShowSettings(!showSettings)}
            title="Caption Settings"
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-indigo-400 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              title="Turn off live captions"
              className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}