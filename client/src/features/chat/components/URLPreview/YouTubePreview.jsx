import React from 'react';

export default function YouTubePreview({ preview }) {
  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2.5 block max-w-md border border-gray-200 dark:border-gray-700/80 rounded-xl overflow-hidden bg-white dark:bg-gray-800 shadow-sm hover:shadow-md transition-all group"
    >
      {preview.image && (
        <div className="relative aspect-video bg-black overflow-hidden">
          <img src={preview.image} alt={preview.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
            <div className="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 fill-current ml-0.5" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        </div>
      )}
      <div className="p-3">
        <h4 className="font-medium text-xs text-gray-900 dark:text-gray-100 line-clamp-2 leading-snug">{preview.title}</h4>
        {preview.siteName && (
          <p className="text-[11px] text-red-600 dark:text-red-400 mt-1 font-medium">{preview.siteName}</p>
        )}
      </div>
    </a>
  );
}
