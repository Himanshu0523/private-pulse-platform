import { useState, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { useUpdateAvatar } from '../hooks/useUpdateAvatar'

export default function AvatarUpload() {
  const fileInputRef = useRef()
  const [preview, setPreview] = useState(null)
  const uploadMutation = useUpdateAvatar()

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onloadend = () => setPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const handleUpload = () => {
    const file = fileInputRef.current?.files[0]
    if (file) uploadMutation.mutate(file)
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {preview ? (
        <img src={preview} alt="Preview" className="w-24 h-24 rounded-full object-cover" />
      ) : (
        <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-gray-500">
          No Image
        </div>
      )}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
          Select Image
        </Button>
        <Button onClick={handleUpload} disabled={uploadMutation.isPending}>
          {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
        </Button>
      </div>
    </div>
  )
}