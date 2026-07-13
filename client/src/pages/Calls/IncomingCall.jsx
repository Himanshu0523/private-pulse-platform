import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export default function IncomingCallPage() {
  const navigate = useNavigate()

  return (
    <div className="flex h-screen items-center justify-center bg-black text-white">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">Incoming Call</h2>
        <p className="mb-6">You have an incoming call. Answer or reject from the popup.</p>
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    </div>
  )
}