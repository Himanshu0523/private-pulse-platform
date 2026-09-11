import React from 'react';
import IntegrationOverview from '@/features/integrations/components/IntegrationOverview';
import { useAuthStore } from '@/store/authStore';

export default function IntegrationsPage() {
  const user = useAuthStore((s) => s.user);
  const workspaceId = user?.workspaceId || user?.currentWorkspace || user?._id;

  return (
    <div className="max-w-6xl mx-auto w-full p-4 sm:p-6 md:p-8 space-y-6">
      <IntegrationOverview workspaceId={workspaceId} />
    </div>
  );
}
