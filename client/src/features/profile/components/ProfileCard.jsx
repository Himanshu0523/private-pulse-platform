import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { MapPin, Mail, Calendar } from 'lucide-react' // or any icons you like

export default function ProfileCard({ user, isOwn = false }) {
  return (
    <Card className="max-w-2xl mx-auto">
      <div className="flex flex-col items-center space-y-4">
        <img
          src={user.avatar || '/default-avatar.png'}
          alt={user.displayName}
          className="w-24 h-24 rounded-full object-cover border-2 border-primary-100"
        />
        <div className="text-center">
          <h2 className="text-2xl font-bold">{user.displayName}</h2>
          <p className="text-gray-500">{user.email}</p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                user.status === 'online'
                  ? 'bg-green-500'
                  : user.status === 'away'
                  ? 'bg-yellow-500'
                  : user.status === 'busy'
                  ? 'bg-red-500'
                  : 'bg-gray-400'
              }`}
            />
            <span className="text-sm capitalize">{user.status || 'offline'}</span>
          </div>
          {user.bio && <p className="mt-2 text-gray-600 dark:text-gray-400 max-w-md">{user.bio}</p>}
        </div>
        {isOwn && (
          <div className="flex gap-2">
            <Link to="/profile/edit">
              <Button variant="outline">Edit Profile</Button>
            </Link>
            <Link to="/settings">
              <Button variant="outline">Settings</Button>
            </Link>
          </div>
        )}
        {!isOwn && (
          <div className="flex gap-2">
            <Button variant="outline">Send Message</Button>
            <Button variant="outline">Add Friend</Button>
          </div>
        )}
      </div>
    </Card>
  )
}