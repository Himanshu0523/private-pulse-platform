const mongoose = require('mongoose');
const IntegrationCatalog = require('../src/models/IntegrationCatalog');

describe('Integration Catalog', () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/pulse_test_db');
    }
    await IntegrationCatalog.init();
  });

  afterAll(async () => {
    await IntegrationCatalog.deleteMany({});
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  afterEach(async () => {
    await IntegrationCatalog.deleteMany({});
  });

  it('can create a valid new integration item', async () => {
    const item = new IntegrationCatalog({
      key: 'github-test',
      name: 'GitHub Test',
      description: 'GitHub testing integration',
      provider: 'github',
      icon: '/icons/github.svg',
      category: 'DEVELOPER_TOOLS',
      status: 'ACTIVE',
      capabilities: { webhookSupported: true, actionsSupported: true },
      authType: 'GITHUB_APP',
    });
    const saved = await item.save();
    expect(saved._id).toBeDefined();
    expect(saved.key).toBe('github-test');
  });

  it('rejects creation when no capability is enabled', async () => {
    const item = new IntegrationCatalog({
      key: 'invalid-caps',
      name: 'Invalid Caps',
      description: 'Test caps',
      provider: 'test',
      icon: '/icon.png',
      category: 'CUSTOM',
      status: 'ACTIVE',
      capabilities: { webhookSupported: false, actionsSupported: false },
      authType: 'API_KEY',
    });
    await expect(item.save()).rejects.toThrow('At least one capability must be enabled');
  });

  it('rejects duplicate key', async () => {
    await IntegrationCatalog.init();
    const item1 = new IntegrationCatalog({
      key: 'duplicate-key',
      name: 'Dup 1',
      description: 'Desc 1',
      provider: 'p1',
      icon: '/icon1.png',
      category: 'DEVELOPER_TOOLS',
      status: 'ACTIVE',
      capabilities: { webhookSupported: true },
      authType: 'API_KEY',
    });
    await item1.save();

    const item2 = new IntegrationCatalog({
      key: 'duplicate-key',
      name: 'Dup 2',
      description: 'Desc 2',
      provider: 'p2',
      icon: '/icon2.png',
      category: 'DEVELOPER_TOOLS',
      status: 'ACTIVE',
      capabilities: { webhookSupported: true },
      authType: 'API_KEY',
    });
    await expect(item2.save()).rejects.toThrow();
  });

  it('rejects custom webhook and oauth combined capability', async () => {
    const item = new IntegrationCatalog({
      key: 'invalid-combo',
      name: 'Invalid Combo',
      description: 'Test combo',
      provider: 'test',
      icon: '/icon.png',
      category: 'CUSTOM',
      status: 'ACTIVE',
      capabilities: { customWebhookSupported: true, oauthSupported: true },
      authType: 'API_KEY',
    });
    await expect(item.save()).rejects.toThrow('Custom webhook and OAuth are mutually exclusive');
  });
});
