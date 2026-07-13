import { useParams } from 'react-router-dom'
import { getFilePreviewUrl } from '@/features/files/api/files'

export default function FilePreviewPage() {
  const { fileId } = useParams()
  const previewUrl = getFilePreviewUrl(fileId)

  return (
    <div className="h-screen w-screen">
      <iframe
        src={previewUrl}
        className="w-full h-full"
        title="File Preview"
        allow="autoplay"
      />
    </div>
  )
}