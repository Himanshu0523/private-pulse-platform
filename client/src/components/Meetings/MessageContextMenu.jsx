import { forwardRef } from 'react';

const actions = ['Reply', 'Edit', 'Delete', 'Pin', 'Copy'];

export default function MessageContextMenu({ x, y, onAction, onClose }) {
  return (
    <div className="absolute bg-white rounded-lg shadow-xl py-1 z-50" style={{ left: x, top: y }}>
      {actions.map(action => (
        <button
          key={action}
          onClick={() => { onAction(action); onClose(); }}
          className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          {action}
        </button>
      ))}
    </div>
  );
}