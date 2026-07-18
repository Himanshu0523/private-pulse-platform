import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

export default function AnnotationToolbar({ onToolChange, onClear }) {
  return (
    <div className="absolute top-4 left-4 bg-white rounded-lg shadow-lg p-2 flex gap-2 z-50">
      <button onClick={() => onToolChange('pencil')} className="p-2 hover:bg-gray-100 rounded"><PencilIcon className="h-5 w-5" /></button>
      <button onClick={() => onToolChange('highlighter')} className="p-2 hover:bg-gray-100 rounded"><PencilIcon className="h-5 w-5 text-yellow-500" /></button>
      <button onClick={onClear} className="p-2 hover:bg-gray-100 rounded text-red-500"><TrashIcon className="h-5 w-5" /></button>
    </div>
  );
}