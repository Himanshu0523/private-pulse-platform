import { X, FolderOpen, UploadCloud } from 'lucide-react';
import { useRef } from 'react';
import FileItem from './FileItem';

export default function FilesDrawer({ 
  isOpen, 
  onClose, 
  files = [], 
  onUpload 
}) {
  const fileInputRef = useRef(null);

  // Animation classes matching your other drawers
  const drawerClasses = isOpen ? "translate-x-0 shadow-2xl" : "translate-x-full";

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity md:hidden"
          onClick={onClose}
        />
      )}

      {/* Drawer Container */}
      <div className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-surface transition-all duration-300 sm:w-80 md:w-96 ${drawerClasses}`}>
        
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2 text-text">
            <FolderOpen className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-text">Meeting Files</h3>
          </div>
          <button 
            onClick={onClose}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Upload Zone */}
        <div className="p-4">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={onUpload} 
            className="hidden" 
            multiple 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background py-6 transition-colors hover:border-primary hover:bg-primary/5"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface2 text-muted">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-text">Click to upload files</p>
              <p className="text-xs text-muted">Max file size: 50MB</p>
            </div>
          </button>
        </div>

        <div className="mx-4 h-px bg-border" /> {/* Divider */}

        {/* Files List */}
        <div className="flex flex-1 flex-col overflow-y-auto bg-background p-4 space-y-3">
          {files.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <FolderOpen className="mb-3 h-12 w-12 text-muted opacity-50" />
              <p className="text-sm font-medium text-text">No files shared yet</p>
              <p className="text-xs text-muted">Upload a file to share it with the room</p>
            </div>
          ) : (
            files.map((file) => (
              <FileItem 
                key={file.id} 
                file={file} 
                onDownload={(f) => console.log('Downloading', f.name)} 
              />
            ))
          )}
        </div>

      </div>
    </>
  );
}