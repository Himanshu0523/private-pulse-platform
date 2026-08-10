import React from 'react';

export default function JiraPreview({ preview }) {
  const metadata = preview.metadata || preview.extraData || {};
  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2.5 block max-w-md border border-blue-200 dark:border-blue-900/60 rounded-xl overflow-hidden bg-slate-900 text-white shadow-md hover:border-blue-400 transition-all p-3.5 group"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded flex items-center justify-center bg-blue-600 text-white text-xs font-bold">
            🔷
          </div>
          <span className="font-mono font-bold text-xs text-blue-300">{metadata.issueKey || 'JIRA-TICKET'}</span>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30 uppercase tracking-wider">
          {metadata.status || 'Active'}
        </span>
      </div>
      <h4 className="font-semibold text-xs text-gray-100 line-clamp-2 leading-snug mb-1">{preview.title}</h4>
      {preview.description && (
        <p className="text-xs text-gray-400 line-clamp-2">{preview.description}</p>
      )}
    </a>
  );
}
