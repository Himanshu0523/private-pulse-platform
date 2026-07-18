import { useState, useRef } from 'react'
import { useUploadFile } from '../hooks/useUploadFile'
import { Upload } from 'lucide-react'

export default function FileUpload({ conversationId, onSuccess }) {
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef()
  
  // We need to pass onSuccess to useUploadFile or call it after upload
  // Wait, useUploadFile returns the mutation object. We can use .mutateAsync or handle it here.
  const { mutateAsync, isLoading, progress } = useUploadFile(conversationId)

  const handleFile = async (file) => {
    if (file) {
      try {
        const uploadedFile = await mutateAsync(file)
        if (onSuccess && uploadedFile) {
          // Check if uploadedFile is the direct response or data.file
          // In useUploadFile, the mutationFn returns the promise from api.
          // api/files.js uploadFile returns the axios promise.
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
      className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
        dragOver ? 'border-primary-500 bg-primary-50' : 'border-gray-300 dark:border-gray-600'
      }`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
      <p className="text-sm text-gray-500 mb-2">Drag & drop a file here, or</p>
      <button
        onClick={() => fileInputRef.current?.click()}
        className="text-primary-600 underline text-sm"
        disabled={isLoading}
      >
        Browse files
      </button>
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFile(e.target.files[0])}
        className="hidden"
      />

      {isLoading && (
        <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-500 h-2 rounded-full transition-width"
            style={{ width: `${progress}%` }}
          />
          <p className="text-xs mt-1">{progress}% uploaded</p>
        </div>
      )}
    </div>
  )
}