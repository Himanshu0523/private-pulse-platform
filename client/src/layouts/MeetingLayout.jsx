import { Outlet } from 'react-router-dom';
import { useCallSocket } from '@/features/calls/hooks/useCallSocket';
import IncomingCallOverlay from '@/features/calls/components/IncomingCallOverlay';
import OutgoingCallOverlay from '@/features/calls/components/OutgoingCallOverlay';
import ActiveCallBanner from '@/features/calls/components/ActiveCallBanner';

export default function MeetingLayout() {
  // Ensure call socket events (call:ended, call:rejected, etc.) are handled
  // even when the user is in the full-screen meeting view
  useCallSocket();

  return (
    <div className="min-h-screen bg-[#090B0E] text-[var(--pulse-text-primary)] transition-colors duration-200">
      <Outlet />
      <IncomingCallOverlay />
      <OutgoingCallOverlay />
      <ActiveCallBanner />
    </div>
  );
}