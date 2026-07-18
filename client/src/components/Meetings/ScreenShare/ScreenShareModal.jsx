// import { useState } from 'react';

// export default function ScreenShareModal({ onShare, onClose }) {
//   const [audio, setAudio] = useState(false);

//   return (
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
//       <div className="bg-white rounded-xl p-6 w-96">
//         <h2 className="text-lg font-semibold mb-4">Share your screen</h2>
//         <p className="text-sm text-gray-500 mb-3">Choose what to share:</p>
//         <div className="space-y-2">
//           <button
//             onClick={() => onShare('screen', audio)}
//             className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
//           >
//             Entire Screen
//           </button>
//           <button
//             onClick={() => onShare('window', audio)}
//             className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
//           >
//             Application Window
//           </button>
//           <button
//             onClick={() => onShare('tab', audio)}
//             className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
//           >
//             Browser Tab
//           </button>
//         </div>
//         <label className="flex items-center gap-2 mt-3 text-sm">
//           <input type="checkbox" checked={audio} onChange={() => setAudio(!audio)} />
//           Share system audio
//         </label>
//         <div className="flex justify-end gap-2 mt-4">
//           <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">
//             Cancel
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }


import { X, MonitorUp, ShieldAlert } from 'lucide-react';

export default function ScreenShareModal({ onShare, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-surface2 px-4 py-3">
          <div className="flex items-center gap-2">
            <MonitorUp className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-text">Share Your Screen</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-text">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-3 text-sm text-yellow-600 dark:text-yellow-400">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              When you share your screen, all participants will be able to see exactly what is on your selected display or application window. 
              <strong> Please ensure no sensitive information is visible.</strong>
            </p>
          </div>
          
          <p className="text-sm text-muted">
            Your browser will prompt you to select an entire screen, a specific window, or a browser tab.
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border bg-surface2 px-4 py-3">
          <button 
            onClick={onClose}
            className="rounded-xl border border-border bg-transparent px-4 py-2 text-sm font-semibold text-text transition-colors hover:bg-surface"
          >
            Cancel
          </button>
          <button 
            onClick={onShare}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-md shadow-primary/20 transition-all hover:scale-105 hover:bg-primaryHover"
          >
            Start Sharing
          </button>
        </div>

      </div>
    </div>
  );
}