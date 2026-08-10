import { FileText, Image as ImageIcon, Video, File, Download, Loader2 } from 'lucide-react';

// Helper to determine the correct icon based on filename
const getFileIcon = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext)) return ImageIcon;
  if (['mp4', 'webm', 'mov'].includes(ext)) return Video;
  if (['pdf', 'doc', 'docx', 'txt'].includes(ext)) return FileText;
  return File;
};

const renderFileIcon = (filename, className) => {
  const Icon = getFileIcon(filename);
  return <Icon className={className} />;
};

export default function FileItem({ file, onDownload }) {
  return (
    <div className="group flex items-center justify-between rounded-xl border border-border bg-surface p-3 transition-all hover:bg-surface2 hover:shadow-md">
      
      {/* File Info */}
      <div className="flex flex-1 items-center gap-3 overflow-hidden">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {renderFileIcon(file.name, "h-5 w-5")}
        </div>
        
        <div className="flex flex-col overflow-hidden">
          <span className="truncate text-sm font-semibold text-text">
            {file.name}
          </span>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span>{file.size || 'Unknown size'}</span>
            <span>•</span>
            <span className="truncate">Shared by {file.senderName || 'Unknown'}</span>
          </div>
        </div>
      </div>

      {/* Action / Status */}
      <div className="ml-3 flex shrink-0 items-center">
        {file.uploading ? (
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{file.progress}%</span>
          </div>
        ) : (
          <button 
            onClick={() => onDownload(file)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface2 text-muted opacity-0 transition-all hover:bg-primary hover:text-white group-hover:opacity-100"
            title="Download File"
          >
            <Download className="h-4 w-4" />
          </button>
        )}
      </div>
      
    </div>
  );
}