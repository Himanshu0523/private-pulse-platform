import React from 'react';

export default function GenericPreview({ preview }) {
  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2.5 block max-w-md border border-gray-200 dark:border-gray-700/80 rounded-xl overflow-hidden bg-white dark:bg-gray-800 shadow-sm hover:border-blue-500 dark:hover:border-blue-400 transition-all group"
    >
      {preview.image && (
        <div className="max-h-40 overflow-hidden bg-gray-100 dark:bg-gray-900">
          <img src={preview.image} alt={preview.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        </div>
      )}
      <div className="p-3">
        <div className="flex items-center gap-1.5 mb-1">
          {preview.favicon && <img src={preview.favicon} alt="" className="w-3.5 h-3.5 rounded-xs" />}
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium truncate uppercase tracking-wider">{preview.siteName || new URL(preview.url).hostname}</span>
        </div>
        {preview.title && (
          <h4 className="font-semibold text-xs text-gray-900 dark:text-gray-100 line-clamp-1 mb-1">{preview.title}</h4>
        )}
        {preview.description && (
          <p className="text-[11px] text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">{preview.description}</p>
        )}
      </div>
    </a>
  );
}
