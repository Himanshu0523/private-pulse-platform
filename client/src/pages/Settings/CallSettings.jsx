// client/src/pages/Settings/CallSettings.jsx
import { Card } from '@/components/ui/Card';

export default function CallSettingsPage() {
  return (
    <div className="py-8">
      <h1 className="text-3xl font-bold mb-6">Call Settings</h1>
      
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Audio & Video Devices</h2>
        <p className="text-gray-500">
          Settings for microphone sensitivity, camera input, and output devices will appear here.
        </p>
      </Card>
    </div>
  );
}