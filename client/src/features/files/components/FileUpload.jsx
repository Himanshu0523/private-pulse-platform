import { useState, useRef } from 'react'
import { useUploadFile } from '../hooks/useUploadFile'
import { Upload, Loader2, FileUp } from 'lucide-react'

export default function FileUpload({ conversationId, onSuccess }) {
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef()

  const { mutateAsync, isPending, progress } = useUploadFile(conversationId)

  const handleFile = async (file) => {
    if (file) {
      try {
        const uploadedFile = await mutateAsync(file)
        if (onSuccess && uploadedFile) {
          onSuccess(uploadedFile.data?.file || uploadedFile.data || uploadedFile)
        }
      } catch (err) {
        console.error("Upload failed in FileUpload", err)
      }
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }

  return (
    <div
      className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all duration-200 backdrop-blur-md ${
        dragOver
          ? 'border-primary bg-primary/10 scale-[1.01]'
          : 'border-border/80 bg-surface/60 dark:bg-surface/80 hover:border-primary/50'
      }`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3 border border-primary/20">
        <FileUp className="w-6 h-6" />
      </div>
      <p className="text-sm font-medium text-text mb-1">Drag & drop files here to upload</p>
      <p className="text-xs text-muted mb-4">Supports images, videos, PDFs, and documents up to 25MB</p>
      
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isPending}
        className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-50 inline-flex items-center gap-2"
      >
        {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        Browse Files
      </button>

      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFile(e.target.files[0])}
        className="hidden"
      />

      {isPending && (
        <div className="mt-4 w-full bg-surface2 rounded-full h-2 overflow-hidden border border-border/60">
          <div
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
          <p className="text-[11px] text-muted mt-1.5 font-mono">{progress}% uploaded</p>
        </div>
      )}
    </div>
  )
}