import { useCallHistory } from '@/features/calls/hooks/useCallHistory'
import { Card } from '@/components/ui/Card'
import Spinner from '@/components/ui/Spinner'

export default function CallHistoryPage() {
    const { data, isLoading, isError, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useCallHistory();

    if (isLoading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Spinner size="lg" />
            </div>
        )
    }

    if (isError) {
        return (
            <div className="flex h-screen items-center justify-center">
                <p className="text-red-600">Error: {error.message}</p>
            </div>
        )
    }

    const calls = data?.calls ?? []; // safe flattening
    if (calls.length === 0) {
        return (
            <div className="flex h-64 items-center justify-center">
                <p className="text-gray-500">No call history.</p>
            </div>
        )
    } 

  return (
    <div className="py-6">
      <h1 className="text-2xl font-bold mb-6">Call History</h1>
      <div className="space-y-4">
        {calls?.map(call => (
          <Card key={call._id} className="flex justify-between items-center">
            <div>
              <p className="font-medium">
                {call.type === 'video' ? 'Video' : 'Audio'} call with {call.participants?.map(p => p.displayName).join(', ')}
              </p>
              <p className="text-sm text-gray-500">
                {new Date(call.startedAt).toLocaleString()} – Duration: {Math.floor((call.duration ?? 0) / 60)}m {(call.duration ?? 0) % 60}s              </p>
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
      {data?.hasMore && (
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