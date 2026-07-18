import { useState } from 'react';

const tabs = ['Audio', 'Video', 'Shortcuts', 'Accessibility'];

export default function SettingsDrawer({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('Audio');

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl flex flex-col z-30">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold">Settings</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">✕</button>
      </div>
      <div className="flex border-b">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-sm ${activeTab === tab ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500'}`}
          >
            {tab}
          </button>
        ))}
      </div>
      <div className="flex-1 p-4 overflow-y-auto">
        {activeTab === 'Audio' && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium block">Microphone</label>
              <select className="w-full border rounded px-2 py-1 mt-1"><option>Default</option></select>
            </div>
            <div>
              <label className="text-sm font-medium block">Speaker</label>
              <select className="w-full border rounded px-2 py-1 mt-1"><option>Default</option></select>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Noise cancellation</span>
              <label className="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" className="peer sr-only" />
                <div className="h-5 w-9 rounded-full bg-gray-200 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-blue-600"></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Push to talk</span>
              <label className="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" className="peer sr-only" />
                <div className="h-5 w-9 rounded-full bg-gray-200 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        )}
        {activeTab === 'Video' && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium block">Camera</label>
              <select className="w-full border rounded px-2 py-1 mt-1"><option>Default</option></select>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">HD</span>
              <label className="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" className="peer sr-only" />
                <div className="h-5 w-9 rounded-full bg-gray-200 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-blue-600"></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Mirror</span>
              <label className="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" className="peer sr-only" />
                <div className="h-5 w-9 rounded-full bg-gray-200 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        )}
        {activeTab === 'Shortcuts' && (
          <div className="space-y-2 text-sm">
            <p><kbd className="bg-gray-100 px-2 py-0.5 rounded">Space</kbd> Push to talk</p>
            <p><kbd className="bg-gray-100 px-2 py-0.5 rounded">V</kbd> Toggle video</p>
            <p><kbd className="bg-gray-100 px-2 py-0.5 rounded">S</kbd> Share screen</p>
            <p><kbd className="bg-gray-100 px-2 py-0.5 rounded">H</kbd> Toggle chat</p>
            <p><kbd className="bg-gray-100 px-2 py-0.5 rounded">R</kbd> Raise hand</p>
          </div>
        )}
        {activeTab === 'Accessibility' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Live captions</span>
              <label className="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" className="peer sr-only" />
                <div className="h-5 w-9 rounded-full bg-gray-200 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-blue-600"></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">High contrast</span>
              <label className="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" className="peer sr-only" />
                <div className="h-5 w-9 rounded-full bg-gray-200 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}