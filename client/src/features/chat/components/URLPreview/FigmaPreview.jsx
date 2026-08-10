import React from 'react';

export default function FigmaPreview({ preview }) {
  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2.5 block max-w-md border border-purple-200 dark:border-purple-900/60 rounded-xl overflow-hidden bg-gradient-to-br from-purple-900 to-indigo-950 text-white shadow-md hover:border-purple-400 transition-all p-3.5 group"
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="w-5 h-5 rounded flex items-center justify-center bg-purple-600 text-white text-xs font-bold">
          🎨
        </div>
        <span className="font-semibold text-xs text-purple-200 tracking-wide uppercase">Figma Design File</span>
      </div>
      {preview.image && (
        <div className="relative max-h-36 rounded-lg overflow-hidden bg-black/40 mb-2 border border-white/10">
          <img src={preview.image} alt={preview.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        </div>
      )}
      <h4 className="font-bold text-sm text-white line-clamp-1 mb-1">{preview.title || 'My New Landing Page'}</h4>
      {preview.description && (
        <p className="text-xs text-purple-200/80 line-clamp-2 leading-snug">{preview.description}</p>
      )}
    </a>
  );
}
