import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export default function NotFoundPage() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold">404</h1>
        <p className="text-xl mt-4">Page not found</p>
        <Link to="/" className="mt-6 inline-block">
          <Button variant="outline">Go Home</Button>
        </Link>
      </div>
    </div>
  )
}