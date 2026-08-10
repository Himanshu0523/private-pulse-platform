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
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      <Outlet />
      <IncomingCallOverlay />
      <OutgoingCallOverlay />
      <ActiveCallBanner />
    </div>
  );
}