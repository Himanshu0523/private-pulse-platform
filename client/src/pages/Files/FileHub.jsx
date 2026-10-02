import { useState, useEffect, useMemo } from 'react';
import apiClient from '@/services/axios';
import Spinner from '@/components/ui/Spinner';
import {
  Folder,
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Archive,
  Download,
  Trash2,
  Search,
  Grid,
  List as ListIcon,
  HardDrive,
  FileUp,
  ExternalLink
} from 'lucide-react';

export default function FileHub() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  useEffect(() => {
    fetchMyFiles();
  }, []);

  const fetchMyFiles = async () => {
    try {
      setLoading(true);
      const { data } = await apiClient.get('/files/my-files');
      setFiles(data.files || []);
    } catch (err) {
      console.error('Failed to load files:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (fileId) => {
    if (!confirm('Are you sure you want to delete this file?')) return;
    try {
      await apiClient.delete(`/files/${fileId}`);
      setFiles(prev => prev.filter(f => f._id !== fileId));
    } catch (err) {
      console.error('Failed to delete file:', err);
    }
  };

  const handleDownload = async (fileId, originalName) => {
    try {
      const { data } = await apiClient.get(`/files/${fileId}/download-url`);
      if (data.downloadUrl) {
        const link = document.createElement('a');
        link.href = data.downloadUrl;
        link.download = originalName || 'download';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error('Failed to download file:', err);
    }
  };

  const categories = [
    { id: 'all', label: 'All Files', icon: Folder },
    { id: 'image', label: 'Images', icon: ImageIcon },
    { id: 'document', label: 'Documents', icon: FileText },
    { id: 'video', label: 'Videos', icon: VideoIcon },
    { id: 'audio', label: 'Audio', icon: Music },
  ];

  const getCategory = (mimetype) => {
    if (!mimetype) return 'other';
    if (mimetype.startsWith('image/')) return 'image';
    if (mimetype.startsWith('video/')) return 'video';
    if (mimetype.startsWith('audio/')) return 'audio';
    if (mimetype.includes('pdf') || mimetype.includes('text') || mimetype.includes('word') || mimetype.includes('document')) return 'document';
    return 'other';
  };

  // Format bytes helper
  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Filtered files
  const filteredFiles = useMemo(() => {
    return files.filter(file => {
      const matchesSearch = file.originalName?.toLowerCase().includes(searchQuery.toLowerCase());
      const cat = getCategory(file.mimetype);
      const matchesCat = activeCategory === 'all' || cat === activeCategory;
      return matchesSearch && matchesCat;
    });
  }, [files, searchQuery, activeCategory]);

  // Statistics
  const stats = useMemo(() => {
    const totalSize = files.reduce((acc, f) => acc + (f.size || 0), 0);
    const imageCount = files.filter(f => getCategory(f.mimetype) === 'image').length;
    const docCount = files.filter(f => getCategory(f.mimetype) === 'document').length;
    const videoCount = files.filter(f => getCategory(f.mimetype) === 'video').length;

    return {
      totalSize: formatBytes(totalSize),
      totalCount: files.length,
      imageCount,
      docCount,
      videoCount,
    };
  }, [files]);

  const renderFileIcon = (mimetype) => {
    const cat = getCategory(mimetype);
    switch (cat) {
      case 'image': return <ImageIcon className="h-6 w-6 text-blue-500" />;
      case 'video': return <VideoIcon className="h-6 w-6 text-purple-500" />;
      case 'audio': return <Music className="h-6 w-6 text-emerald-500" />;
      case 'document': return <FileText className="h-6 w-6 text-amber-500" />;
      default: return <Archive className="h-6 w-6 text-slate-500" />;
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="w-full max-w-7xl mx-auto min-h-full flex flex-col p-3 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Folder className="h-7 w-7 sm:h-8 sm:w-8 text-primary shrink-0" />
            Files
          </h1>
          <p className="text-muted mt-1 text-xs sm:text-sm">
            Everything you've shared, in one place.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-[var(--pulse-primary-hover)] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Storage</span>
            <HardDrive className="h-5 w-5" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--pulse-text)]">{stats.totalSize || 'Nothing stored'}</p>
          <p className="text-xs text-[var(--pulse-text-muted)] mt-1">{stats.totalCount > 0 ? `${stats.totalCount} items` : 'yet'}</p>
        </div>

        <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-[var(--pulse-primary-hover)] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Images</span>
            <ImageIcon className="h-5 w-5" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--pulse-text)]">{stats.imageCount}</p>
          <p className="text-xs text-[var(--pulse-text-muted)] mt-1">Photos & graphics</p>
        </div>

        <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-[var(--pulse-primary-hover)] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Documents</span>
            <FileText className="h-5 w-5" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--pulse-text)]">{stats.docCount}</p>
          <p className="text-xs text-[var(--pulse-text-muted)] mt-1">PDFs & text files</p>
        </div>

        <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-[var(--pulse-primary-hover)] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Videos</span>
            <VideoIcon className="h-5 w-5" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--pulse-text)]">{stats.videoCount}</p>
          <p className="text-xs text-[var(--pulse-text-muted)] mt-1">Video recordings</p>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] rounded-2xl shadow-2xs flex flex-col overflow-hidden min-h-[400px]">
        
        {/* Controls Bar */}
        <div className="p-3 sm:p-4 border-b border-[var(--pulse-border-subtle)] flex flex-col md:flex-row gap-3 sm:gap-4 items-stretch md:items-center justify-between bg-[var(--pulse-surface-hover)]">
          
          {/* Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
            {categories.map(cat => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
                      : 'text-[var(--pulse-text-secondary)] hover:bg-[var(--pulse-surface)] hover:text-[var(--pulse-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search & View Mode Switcher */}
          <div className="flex items-center gap-2 sm:gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--pulse-text-muted)]" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] text-[var(--pulse-text)] placeholder:text-[var(--pulse-text-muted)] focus:border-[var(--pulse-primary)] outline-none transition-all text-xs sm:text-sm"
              />
            </div>

            <div className="flex items-center bg-[var(--pulse-surface)] p-1 rounded-xl shrink-0 border border-[var(--pulse-border-subtle)]">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] font-bold' : 'text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text)]'
                }`}
                title="Grid View"
              >
                <Grid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'list' ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] font-bold' : 'text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text)]'
                }`}
                title="List View"
              >
                <ListIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {filteredFiles.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-8 space-y-3">
              <div className="h-14 w-14 bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border border-[var(--pulse-primary)]/20 rounded-2xl flex items-center justify-center shadow-2xs">
                <Folder className="h-7 w-7" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--pulse-text)]">No files found</h3>
              <p className="text-[var(--pulse-text-secondary)] text-xs sm:text-sm max-w-sm leading-relaxed">
                {searchQuery ? "No files match your search filter." : "Files shared in your direct chats and video calls will automatically show up here."}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            /* Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {filteredFiles.map(file => (
                <div
                  key={file._id}
                  className="group bg-white dark:bg-slate-900 border border-border hover:border-primary/50 rounded-2xl p-3.5 sm:p-4 transition-all hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-2.5 sm:p-3 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        {renderFileIcon(file.mimetype)}
                      </div>
                      <span className="text-[11px] text-muted font-medium bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                        {formatBytes(file.size)}
                      </span>
                    </div>

                    <h4 className="font-semibold text-slate-900 dark:text-white truncate text-xs sm:text-sm" title={file.originalName}>
                      {file.originalName}
                    </h4>
                    <p className="text-[11px] text-muted mt-1">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3 sm:mt-4 pt-3 border-t border-border/50">
                    <button
                      onClick={() => handleDownload(file._id, file.originalName)}
                      className="flex items-center gap-1 text-xs text-primary hover:underline font-medium"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                    <button
                      onClick={() => handleDelete(file._id)}
                      className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors"
                      title="Delete File"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* List View */
            <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-white dark:bg-slate-900">
              {filteredFiles.map(file => (
                <div
                  key={file._id}
                  className="flex items-center justify-between p-3 sm:p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 pr-2 sm:pr-4">
                    <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
                      {renderFileIcon(file.mimetype)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                        {file.originalName}
                      </p>
                      <p className="text-[11px] text-muted truncate">
                        {file.mimetype || 'Unknown type'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                    <span className="text-[11px] sm:text-xs text-muted font-medium whitespace-nowrap">
                      {formatBytes(file.size)}
                    </span>
                    <span className="text-[11px] sm:text-xs text-muted hidden sm:inline whitespace-nowrap">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-1 sm:gap-2">
                      <button
                        onClick={() => handleDownload(file._id, file.originalName)}
                        className="p-1.5 hover:bg-primary/10 text-primary rounded-lg transition-colors"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(file._id)}
                        className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
