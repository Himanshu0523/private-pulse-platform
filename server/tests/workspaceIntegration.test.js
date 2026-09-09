const mongoose = require('mongoose');
const WorkspaceIntegration = require('../src/models/WorkspaceIntegration');
const IntegrationCatalog = require('../src/models/IntegrationCatalog');

describe('Workspace Integration', () => {
  let catalogId;
  const mockWorkspaceId = new mongoose.Types.ObjectId();
  const mockUserId = new mongoose.Types.ObjectId();

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/pulse_test_db');
    }
    const catalog = new IntegrationCatalog({
      key: 'workspace-test-item',
      name: 'Test Item',
      description: 'Test catalog item',
      provider: 'test',
      icon: '/icon.png',
      category: 'DEVELOPER_TOOLS',
      status: 'ACTIVE',
      capabilities: { webhookSupported: true },
      authType: 'WEBHOOK_SECRET',
    });
    const savedCatalog = await catalog.save();
    catalogId = savedCatalog._id;
  });

  afterAll(async () => {
    await WorkspaceIntegration.deleteMany({});
    await IntegrationCatalog.deleteMany({});
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  afterEach(async () => {
    await WorkspaceIntegration.deleteMany({});
  });

  it('can connect integration to workspace', async () => {
    const connection = new WorkspaceIntegration({
      workspaceId: mockWorkspaceId,
      integrationId: catalogId,
      connectedBy: mockUserId,
      status: 'ACTIVE',
      healthStatus: 'HEALTHY',
    });
    const saved = await connection.save();
    expect(saved._id).toBeDefined();
    expect(saved.status).toBe('ACTIVE');
    expect(saved.healthStatus).toBe('HEALTHY');
  });

  it('prevents duplicate connection for same workspace and integration', async () => {
    const conn1 = new WorkspaceIntegration({
      workspaceId: mockWorkspaceId,
      integrationId: catalogId,
      connectedBy: mockUserId,
      status: 'ACTIVE',
    });
    await conn1.save();

    const conn2 = new WorkspaceIntegration({
      workspaceId: mockWorkspaceId,
      integrationId: catalogId,
      connectedBy: mockUserId,
      status: 'ACTIVE',
    });
    await expect(conn2.save()).rejects.toThrow();
  });
});
