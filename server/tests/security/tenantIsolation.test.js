const mongoose = require('mongoose');
const express = require('express');
const request = require('supertest');
const jwtUtils = require('../../src/utils/jwt');

// Models
const User = require('../../src/models/User');
const Workspace = require('../../src/models/Workspace');
const WorkspaceMember = require('../../src/models/WorkspaceMember');
const Conversation = require('../../src/models/Conversation');
const Message = require('../../src/models/Message');
const File = require('../../src/models/File');
const KnowledgeArticle = require('../../src/models/KnowledgeArticle');
const IntegrationRoutingRule = require('../../src/models/IntegrationRoutingRule');

// Services & Routes
const { searchAdvanced } = require('../../src/services/advanced-search.service');
const setupChatSocket = require('../../src/socket/chat.socket');
const setupWorkspaceSocket = require('../../src/socket/workspace.socket');

jest.mock('../../src/models/ComplianceLog', () => ({
  create: jest.fn().mockResolvedValue({}),
}));

describe('Phase 2.2: Authorization Matrix & Multi-Tenant Isolation Proofs', () => {
  let userA, userB;
  let workspaceA, workspaceB;
  let memberA, memberB;
  let convoA, convoB;
  let messageA, messageB;
  let fileB;
  let articleB;
  let tokenA, tokenB;

  beforeAll(async () => {
    // Generate distinct ObjectIds
    userA = { _id: new mongoose.Types.ObjectId(), email: 'alice@tenant-a.com', displayName: 'Alice A' };
    userB = { _id: new mongoose.Types.ObjectId(), email: 'bob@tenant-b.com', displayName: 'Bob B' };

    workspaceA = { _id: new mongoose.Types.ObjectId(), name: 'Tenant A Workspace', slug: 'tenant-a' };
    workspaceB = { _id: new mongoose.Types.ObjectId(), name: 'Tenant B Workspace', slug: 'tenant-b' };

    convoA = {
      _id: new mongoose.Types.ObjectId(),
      type: 'direct',
      participants: [{ user: userA._id }]
    };

    convoB = {
      _id: new mongoose.Types.ObjectId(),
      type: 'direct',
      participants: [{ user: userB._id }]
    };

    messageB = {
      _id: new mongoose.Types.ObjectId(),
      conversation: convoB._id,
      sender: userB._id,
      text: 'Confidential Tenant B Financial Report 2026'
    };

    fileB = {
      _id: new mongoose.Types.ObjectId(),
      conversation: convoB._id,
      uploader: userB._id,
      originalName: 'confidential_contracts.pdf'
    };

    articleB = {
      _id: new mongoose.Types.ObjectId(),
      workspace: workspaceB._id,
      title: 'Tenant B Secret Internal Playbook',
      content: 'Top secret knowledge'
    };

    tokenA = jwtUtils.createAccessToken(userA._id);
    tokenB = jwtUtils.createAccessToken(userB._id);
  });

  describe('1. Search Isolation (Tenant A -> Tenant B Message Search)', () => {
    beforeEach(() => {
      jest.spyOn(WorkspaceMember, 'findOne').mockImplementation(({ workspace, user }) => {
        if (workspace.toString() === workspaceB._id.toString() && user.toString() === userA._id.toString()) {
          return Promise.resolve(null); // User A is NOT a member of Workspace B
        }
        if (workspace.toString() === workspaceA._id.toString() && user.toString() === userA._id.toString()) {
          return Promise.resolve({ workspace: workspaceA._id, user: userA._id, role: 'member' });
        }
        return Promise.resolve(null);
      });

      jest.spyOn(Conversation, 'findOne').mockImplementation(({ _id, 'participants.user': user }) => {
        if (_id.toString() === convoB._id.toString() && user.toString() === userA._id.toString()) {
          return Promise.resolve(null); // User A is NOT a participant in Convo B
        }
        if (_id.toString() === convoA._id.toString() && user.toString() === userA._id.toString()) {
          return Promise.resolve(convoA);
        }
        return Promise.resolve(null);
      });

      jest.spyOn(Conversation, 'find').mockReturnValue({
        distinct: jest.fn().mockResolvedValue([convoA._id])
      });
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('rejects search when Tenant A specifies Tenant B workspaceId with 403 Forbidden', async () => {
      await expect(
        searchAdvanced(userA._id, { workspaceId: workspaceB._id.toString(), queryText: 'Confidential' })
      ).rejects.toThrow('Access denied: You are not a member of this workspace');
    });

    it('rejects search when Tenant A specifies Tenant B conversationId with 403 Forbidden', async () => {
      await expect(
        searchAdvanced(userA._id, { conversationId: convoB._id.toString(), queryText: 'Financial' })
      ).rejects.toThrow('Access denied: You are not a participant in this conversation');
    });
  });

  describe('2. AI Feature Isolation (Tenant A -> Tenant B Convo Summary & Smart Replies)', () => {
    let app;

    beforeAll(() => {
      app = express();
      app.use(express.json());
      // Mock authenticated req.user as userA
      app.use((req, res, next) => {
        req.user = userA;
        next();
      });

      const aiController = require('../../src/controllers/ai.controller');
      app.post('/api/ai/summarize/:conversationId', aiController.summarizeChat);
      app.post('/api/ai/messages/:messageId/smart-replies', aiController.getSmartReplies);
    });

    it('blocks Tenant A user from summarizing Tenant B conversation (403)', async () => {
      jest.spyOn(Conversation, 'findOne').mockResolvedValue(null);

      const res = await request(app).post(`/api/ai/summarize/${convoB._id}`);
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Access denied');
    });

    it('blocks Tenant A user from fetching smart replies on Tenant B message (403)', async () => {
      jest.spyOn(Message, 'findById').mockResolvedValue(messageB);
      jest.spyOn(Conversation, 'findOne').mockResolvedValue(null);

      const res = await request(app).post(`/api/ai/messages/${messageB._id}/smart-replies`);
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Access denied');
    });
  });

  describe('3. Knowledge Base Isolation (Tenant A -> Tenant B Articles)', () => {
    let app;

    beforeAll(() => {
      app = express();
      app.use(express.json());
      app.use((req, res, next) => {
        req.user = userA;
        next();
      });

      const knowledgeController = require('../../src/controllers/knowledge.controller');
      app.get('/api/knowledge', knowledgeController.getArticles);
      app.delete('/api/knowledge/articles/:id', knowledgeController.deleteArticle);
    });

    it('blocks Tenant A from querying Tenant B workspace knowledge articles (403)', async () => {
      jest.spyOn(WorkspaceMember, 'findOne').mockResolvedValue(null); // Not a member

      const res = await request(app).get(`/api/knowledge?workspaceId=${workspaceB._id}`);
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Access denied');
    });

    it('blocks Tenant A from deleting Tenant B article (403)', async () => {
      jest.spyOn(KnowledgeArticle, 'findById').mockResolvedValue(articleB);
      jest.spyOn(WorkspaceMember, 'findOne').mockResolvedValue(null);

      const res = await request(app).delete(`/api/knowledge/articles/${articleB._id}`);
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Access denied');
    });
  });

  describe('4. Integration Routing Isolation (Tenant A -> Tenant B Rules)', () => {
    let app;

    beforeAll(() => {
      app = express();
      app.use(express.json());
      app.use((req, res, next) => {
        req.user = userA;
        next();
      });

      const routingController = require('../../src/controllers/integrationRouting.controller');
      app.get('/api/integrations/routing/:workspaceId', routingController.listRules);
      app.post('/api/integrations/routing', routingController.createRule);
    });

    it('blocks Tenant A from listing routing rules of Workspace B (403)', async () => {
      jest.spyOn(WorkspaceMember, 'findOne').mockResolvedValue(null);

      const res = await request(app).get(`/api/integrations/routing/${workspaceB._id}`);
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Access denied');
    });

    it('blocks Tenant A from creating a routing rule on Workspace B (403)', async () => {
      jest.spyOn(WorkspaceMember, 'findOne').mockResolvedValue(null);

      const res = await request(app).post('/api/integrations/routing').send({
        workspaceId: workspaceB._id.toString(),
        integrationId: '607f1f77bcf86cd799439099',
        externalResourceId: 'repo-1',
        channelId: '607f1f77bcf86cd799439088'
      });
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Access denied');
    });
  });

  describe('5. Files Isolation (Tenant A -> Tenant B Files)', () => {
    let app;

    beforeAll(() => {
      app = express();
      app.use(express.json());
      app.use((req, res, next) => {
        req.user = userA;
        next();
      });

      const fileController = require('../../src/controllers/file.controller');
      app.get('/api/files/:fileId/download-url', fileController.getDownloadUrl);
      app.get('/api/files/conversation/:conversationId', fileController.listFiles);
    });

    it('blocks Tenant A from obtaining download URL for file in Tenant B conversation (403)', async () => {
      jest.spyOn(File, 'findById').mockResolvedValue(fileB);
      jest.spyOn(Conversation, 'findById').mockResolvedValue(convoB); // userA is not in participants

      const res = await request(app).get(`/api/files/${fileB._id}/download-url`);
      expect(res.status).toBe(403);
      expect(res.body.message).toBe('Not authorized.');
    });

    it('blocks Tenant A from listing files inside Tenant B conversation (403)', async () => {
      jest.spyOn(Conversation, 'findById').mockResolvedValue(convoB);

      const res = await request(app).get(`/api/files/conversation/${convoB._id}`);
      expect(res.status).toBe(403);
      expect(res.body.message).toBe('Not authorized.');
    });
  });

  describe('6. Socket.IO Tenant Isolation', () => {
    it('blocks User A from joining Tenant B workspace broadcast room', async () => {
      const socket = {
        userId: userA._id.toString(),
        join: jest.fn(),
        emit: jest.fn(),
        on: jest.fn((event, handler) => {
          if (event === 'workspace:join') {
            handler(workspaceB._id.toString());
          }
        })
      };

      jest.spyOn(WorkspaceMember, 'findOne').mockResolvedValue(null);

      setupWorkspaceSocket(socket, null);

      // Wait for promise tick
      await new Promise(process.nextTick);

      expect(socket.emit).toHaveBeenCalledWith('workspace:error', {
        message: 'You are not a member of this workspace'
      });
      expect(socket.join).not.toHaveBeenCalled();
    });

    it('blocks User A from joining Tenant B chat conversation', async () => {
      jest.spyOn(User, 'findByIdAndUpdate').mockResolvedValue({});

      const socket = {
        userId: userA._id.toString(),
        join: jest.fn(),
        emit: jest.fn(),
        on: jest.fn()
      };

      let joinChatHandler;
      socket.on.mockImplementation((event, handler) => {
        if (event === 'join-chat') joinChatHandler = handler;
      });

      const io = {
        in: jest.fn().mockReturnValue({ fetchSockets: jest.fn().mockResolvedValue([]) })
      };

      await setupChatSocket(io, socket);

      jest.spyOn(Conversation, 'findById').mockResolvedValue(convoB);

      if (joinChatHandler) {
        await joinChatHandler(convoB._id.toString());
      }

      expect(socket.emit).toHaveBeenCalledWith('chat:error', {
        message: 'Not authorized to join this chat.'
      });
      expect(socket.join).not.toHaveBeenCalled();
    });
  });

  describe('7. Admin / Compliance Isolation', () => {
    let app;

    beforeAll(() => {
      app = express();
      app.use(express.json());

      const complianceRouter = require('../../src/routes/compliance.routes');
      app.use('/api/compliance', complianceRouter);
    });

    it('blocks non-admin user from accessing compliance dashboard (403)', async () => {
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(userA)
        })
      });
      jest.spyOn(WorkspaceMember, 'findOne').mockResolvedValue(null); // No admin role

      const res = await request(app)
        .get('/api/compliance/dashboard')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Requires administrator privileges');
    });
  });
});
