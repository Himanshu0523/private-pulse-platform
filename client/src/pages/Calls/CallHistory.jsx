import { useCallHistory } from '@/features/calls/hooks/useCallHistory'
import { Card } from '@/components/ui/Card'
import { format } from 'date-fns' // optional, but you can just show date string

export default function CallHistoryPage() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useCallHistory()

  return (
    <div className="py-6">
      <h1 className="text-2xl font-bold mb-6">Call History</h1>
      <div className="space-y-4">
        {data?.pages.flatMap(page => page.calls).map(call => (
          <Card key={call._id} className="flex justify-between items-center">
            <div>
              <p className="font-medium">
                {call.type === 'video' ? 'Video' : 'Audio'} call with {call.participants?.map(p => p.displayName).join(', ')}
              </p>
              <p className="text-sm text-gray-500">
                {new Date(call.startedAt).toLocaleString()} – Duration: {Math.floor(call.duration / 60)}m {call.duration % 60}s
              </p>
              <span className={`inline-block px-2 py-1 rounded text-xs mt-1 ${
                call.status === 'missed' ? 'bg-red-100 text-red-600' :
                call.status === 'accepted' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {call.status}
              </span>
            </div>
          </Card>
        ))}
      </div>
      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-4 text-primary-600 underline"
        >
          Load more
        </button>
      )}
    </div>
  )
}