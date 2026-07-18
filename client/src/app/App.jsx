import { createPortal } from 'react-dom';
import { AppProviders } from './providers';
import { AppRouter } from './router';
import { useCallListener } from '@/features/calls/hooks/useCallListener';
import IncomingCallOverlay from '@/features/calls/components/IncomingCallOverlay';

function AppContent() {
  useCallListener();
  return (
    <>
      <AppRouter />
      {createPortal(<IncomingCallOverlay />, document.body)}
    </>
  );
}

export function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}