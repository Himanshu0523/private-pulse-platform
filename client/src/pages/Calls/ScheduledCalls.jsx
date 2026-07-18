import { Card } from '@/components/ui/Card';

export default function ScheduledCallsPage() {
  const scheduledCalls = []; 

  return (
    <div className="py-8">
      <h1 className="text-3xl font-bold mb-6">Scheduled Calls</h1>
      
      {scheduledCalls.length === 0 ? (
        <div className="flex h-64 items-center justify-center border-2 border-dashed border-gray-200 rounded-xl">
          <p className="text-gray-500">No upcoming scheduled calls.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {scheduledCalls.map((call) => (
            <Card key={call.id} className="p-4">
              <p className="font-medium">{call.title}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}