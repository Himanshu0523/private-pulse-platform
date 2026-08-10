import { AppProviders } from "./providers";
import { AppRouter } from "./router";
import { WorkspaceProvider } from "@/context/WorkspaceContext";

/**
 * Root App component.
 *
 * Call socket listeners (useCallSocket) and IncomingCallOverlay are mounted
 * inside DashboardLayout and MeetingLayout respectively — NOT here.
 * This prevents duplicate event handlers and duplicate overlay renders.
 */
export function App() {
  return (
    <AppProviders>
      <WorkspaceProvider>
        <AppRouter />
      </WorkspaceProvider>
    </AppProviders>
  );
}
