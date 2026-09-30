import IntegrationOverview from '@/features/integrations/components/IntegrationOverview';
import { useAuthStore } from '@/store/authStore';

export default function IntegrationsPage() {
  const user = useAuthStore((s) => s.user);
  const workspaceId = user?.workspaceId || user?.currentWorkspace || user?._id;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 pb-12 w-full animate-fadeInUp">
      <IntegrationOverview workspaceId={workspaceId} />
    </div>
  );
}
