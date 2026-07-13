import { useState } from 'react';
import { ArrowDownTrayIcon, TrashIcon } from '@heroicons/react/24/outline';

export default function FilesTab({ files, onUpload }) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b text-sm font-medium">Shared Files</div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {files.map(file => (
          <div key={file.id} className="flex items-center justify-between bg-gray-50 rounded p-2">
            <span className="text-sm truncate flex-1">{file.name}</span>
            <div className="flex gap-1">
              <button className="text-blue-600"><ArrowDownTrayIcon className="h-4 w-4" /></button>
              <button className="text-red-500"><TrashIcon className="h-4 w-4" /></button>
            </div>
            {file.uploading && <div className="w-full bg-gray-200 rounded-full h-1"><div className="bg-blue-500 h-1 rounded-full" style={{ width: `${file.progress}%` }}></div></div>}
          </div>
        ))}
      </div>
      <div className="p-2 border-t">
        <label className="cursor-pointer text-sm text-blue-600 hover:underline">+ Upload file</label>
        <input type="file" className="hidden" onChange={onUpload} />
      </div>
    </div>
  );
}