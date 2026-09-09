const mongoose = require('mongoose');
const Conversation = require('../src/models/Conversation');
const validateChannelSecurity = require('../src/middleware/validateChannelSecurity');

describe('E2EE Security Rules & Enforcement', () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/pulse_test_db');
    }
  });

  afterAll(async () => {
    await Conversation.deleteMany({});
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  afterEach(async () => {
    await Conversation.deleteMany({});
  });

  it('defaults new conversation securityMode to E2EE_ONLY', async () => {
    const conversation = new Conversation({
      type: 'group',
      groupName: 'Secure Dev Team',
    });
    const saved = await conversation.save();
    expect(saved.securityMode).toBe('E2EE_ONLY');
    expect(saved.isEncrypted).toBe(true);
  });

  it('blocks integration event middleware on E2EE_ONLY channel', async () => {
    const conversation = new Conversation({
      type: 'group',
      groupName: 'Secure Channel',
      securityMode: 'E2EE_ONLY',
      isEncrypted: true,
    });
    await conversation.save();

    const req = { params: { channelId: conversation._id.toString() } };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const next = jest.fn();

    await validateChannelSecurity(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      code: 'E2EE_VIOLATION',
    }));
    expect(next).not.toHaveBeenCalled();
  });

  it('allows integration event middleware when channel securityMode is SERVER_PROCESSED and isEncrypted is false', async () => {
    const conversation = new Conversation({
      type: 'group',
      groupName: 'Integration Channel',
      securityMode: 'SERVER_PROCESSED',
      isEncrypted: false,
    });
    await conversation.save();

    const req = { params: { channelId: conversation._id.toString() } };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const next = jest.fn();

    await validateChannelSecurity(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});
