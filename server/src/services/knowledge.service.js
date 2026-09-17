const Groq = require('groq-sdk');
const KnowledgeArticle = require('../models/KnowledgeArticle');
const KnowledgeQuota = require('../models/KnowledgeQuota');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

const FREE_TIER_LIMIT_BYTES = 50 * 1024; // 50 KB

/**
 * Get or initialize workspace/user quota doc for current month
 */
const getQuota = async (workspaceId, userId) => {
  const currentMonth = new Date().toISOString().substring(0, 7);
  const query = workspaceId ? { workspace: workspaceId, currentMonth } : { user: userId, currentMonth };

  let quotaDoc = await KnowledgeQuota.findOne(query);

  if (!quotaDoc) {
    // Check if there's a previous month doc to inherit tier
    const previousDoc = await KnowledgeQuota.findOne(
      workspaceId ? { workspace: workspaceId } : { user: userId }
    ).sort({ createdAt: -1 });

    const tier = previousDoc ? previousDoc.tier : 'free';

    quotaDoc = await KnowledgeQuota.create({
      workspace: workspaceId || null,
      user: userId || null,
      tier,
      monthlyLimitBytes: tier === 'paid' ? Infinity : FREE_TIER_LIMIT_BYTES,
      monthlyUsedBytes: 0,
      currentMonth,
    });
  }

  return quotaDoc;
};

/**
 * Update Tier (Free vs Paid)
 */
const updateTier = async (workspaceId, userId, tier) => {
  const currentMonth = new Date().toISOString().substring(0, 7);
  const query = workspaceId ? { workspace: workspaceId, currentMonth } : { user: userId, currentMonth };

  const quota = await KnowledgeQuota.findOneAndUpdate(
    query,
    {
      tier,
      monthlyLimitBytes: tier === 'paid' ? 999999999 : FREE_TIER_LIMIT_BYTES,
    },
    { returnDocument: 'after', upsert: true }
  );

  return quota;
};

/**
 * Auto-extract & organize discussions into searchable wiki articles
 */
const autoIndexConversation = async (conversationId, workspaceId, userId) => {
  const quota = await getQuota(workspaceId, userId);

  // Fetch recent 100 messages from the conversation
  const messages = await Message.find({ conversation: conversationId })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('sender', 'displayName username avatar')
    .lean();

  if (!messages || messages.length === 0) {
    throw new Error('No messages found in this conversation to index.');
  }

  messages.reverse();

  const transcriptLines = messages.map(m => {
    const name = m.sender?.displayName || m.sender?.username || 'Team Member';
    return `${name} [${new Date(m.createdAt).toLocaleDateString()}]: ${m.content}`;
  });

  const transcriptText = transcriptLines.join('\n');
  const transcriptSizeBytes = Buffer.byteLength(transcriptText, 'utf8');

  // Check quota for free tier
  if (quota.tier === 'free') {
    if (quota.monthlyUsedBytes + transcriptSizeBytes > FREE_TIER_LIMIT_BYTES) {
      const usedKB = (quota.monthlyUsedBytes / 1024).toFixed(1);
      const limitKB = (FREE_TIER_LIMIT_BYTES / 1024).toFixed(0);
      throw new Error(
        `Monthly Auto-Index Quota Exceeded (${usedKB} KB / ${limitKB} KB used). Upgrade to Paid Tier for unlimited indexing & 7-day auto-refresh.`
      );
    }
  }

  // Attempt Groq AI extraction
  let extractedArticles = [];
  const apiKey = process.env.GROQ_API_KEY;

  if (apiKey) {
    try {
      const groq = new Groq({ apiKey });
      const prompt = `
You are an expert AI Knowledge Extraction Engine for team institutional memory.
Analyze the conversation transcript below and extract key institutional knowledge items.

Categorize each item into EXACTLY ONE of these categories:
- "Decisions" (Architecture choices, tool selections, design agreements)
- "Processes" (Step-by-step guides, workflows, deployment rules, setup instructions)
- "Lessons Learned" (Post-mortems, bugs solved, gotchas, optimizations)
- "FAQs" (Common questions asked and answered by team)
- "Code Snippets" (Code examples, config blocks, CLI commands)

For each extracted item, respond ONLY with valid JSON formatted as an array of objects:
[
  {
    "title": "Clear concise article title",
    "category": "Decisions|Processes|Lessons Learned|FAQs|Code Snippets",
    "summary": "1-2 sentence executive summary",
    "content": "Detailed markdown explanation including context, rationale, and steps",
    "tags": ["tag1", "tag2"],
    "codeSnippetLanguage": "javascript|json|bash|html|sql",
    "keyContributors": ["Name 1", "Name 2"]
  }
]

Transcript:
"""
${transcriptText.substring(0, 8000)}
"""
`;

      const completion = await groq.chat.completions.create({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
      });

      const responseText = completion.choices[0]?.message?.content?.trim() || '';

      // Clean JSON formatting if enclosed in code block
      const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

      if (cleanJson.startsWith('[')) {
        extractedArticles = JSON.parse(cleanJson);
      }
    } catch (aiErr) {
      console.warn('Groq AI Knowledge Extraction failed, falling back to smart heuristic indexer:', aiErr.message);
    }
  }

  // Fallback heuristic extraction if Groq API key is missing or failed
  if (!extractedArticles || extractedArticles.length === 0) {
    extractedArticles = buildFallbackKnowledgeArticles(messages, transcriptText);
  }

  // Save articles to DB
  const createdDocs = [];
  const currentMonth = new Date().toISOString().substring(0, 7);

  // Map contributors from messages
  const contributorMap = new Map();
  messages.forEach(m => {
    if (m.sender?._id) {
      const uid = m.sender._id.toString();
      const existing = contributorMap.get(uid) || {
        user: m.sender._id,
        name: m.sender.displayName || m.sender.username,
        messageCount: 0,
        score: 10,
      };
      existing.messageCount += 1;
      existing.score += 5;
      contributorMap.set(uid, existing);
    }
  });

  const contributorsList = Array.from(contributorMap.values());

  const sampleSourceMessages = messages.slice(-5).map(m => ({
    messageId: m._id,
    senderName: m.sender?.displayName || m.sender?.username || 'Team Member',
    snippet: m.content ? m.content.substring(0, 120) : '',
    timestamp: m.createdAt,
  }));

  for (const item of extractedArticles) {
    const articleDoc = await KnowledgeArticle.create({
      workspace: workspaceId || null,
      conversation: conversationId,
      title: item.title || 'Untitled Discussion Insight',
      category: item.category || 'Decisions',
      summary: item.summary || item.title,
      content: item.content || item.summary || '',
      tags: Array.isArray(item.tags) ? item.tags : ['team-memory'],
      contributors: contributorsList,
      sourceMessages: sampleSourceMessages,
      indexedSizeBytes: Math.max(100, Math.round(transcriptSizeBytes / extractedArticles.length)),
      createdMonth,
      codeSnippetLanguage: item.codeSnippetLanguage || 'javascript',
      lastVerifiedAt: new Date(),
    });
    createdDocs.push(articleDoc);
  }

  // Update Quota Usage
  quota.monthlyUsedBytes += transcriptSizeBytes;
  await quota.save();

  // Cross-link related articles across time based on tags
  await crossLinkRelatedArticles(workspaceId);

  return {
    articles: createdDocs,
    quota: {
      monthlyUsedBytes: quota.monthlyUsedBytes,
      monthlyLimitBytes: quota.monthlyLimitBytes,
      tier: quota.tier,
    },
  };
};

/**
 * Fallback heuristic extractor when AI service is offline
 */
function buildFallbackKnowledgeArticles(messages, transcriptText) {
  const codeMessages = messages.filter(m => m.content && (m.content.includes('```') || m.content.includes('function') || m.content.includes('const') || m.content.includes('import')));
  const questionMessages = messages.filter(m => m.content && (m.content.includes('?') || m.content.toLowerCase().includes('how to') || m.content.toLowerCase().includes('why')));
  const decisionMessages = messages.filter(m => m.content && (m.content.toLowerCase().includes('agreed') || m.content.toLowerCase().includes('decided') || m.content.toLowerCase().includes('we will use') || m.content.toLowerCase().includes('let\'s go with')));

  const articles = [];

  if (decisionMessages.length > 0) {
    articles.push({
      title: `Team Architectural & Workflow Decisions`,
      category: 'Decisions',
      summary: `Key agreement reached regarding team project guidelines and technical setup.`,
      content: `### Summary of Decisions\n${decisionMessages.map(m => `- **${m.sender?.displayName || 'Member'}**: ${m.content}`).join('\n')}`,
      tags: ['architecture', 'decisions', 'team-agreement'],
    });
  }

  if (codeMessages.length > 0) {
    articles.push({
      title: `Shared Code Patterns & Configuration Snippets`,
      category: 'Code Snippets',
      summary: `Code blocks and technical configuration shared during discussion.`,
      content: `### Code Snippet & Implementation Notes\n${codeMessages.map(m => m.content).join('\n\n')}`,
      tags: ['code', 'snippets', 'config'],
      codeSnippetLanguage: 'javascript',
    });
  }

  if (questionMessages.length > 0) {
    articles.push({
      title: `Team FAQ & Problem Solving Guide`,
      category: 'FAQs',
      summary: `Frequently asked questions and resolution steps from recent conversation.`,
      content: `### Frequently Asked Questions\n${questionMessages.map(m => `**Q:** ${m.content}`).join('\n\n')}`,
      tags: ['faq', 'troubleshooting', 'help'],
    });
  }

  if (articles.length === 0) {
    articles.push({
      title: `Conversation Context & Process Overview`,
      category: 'Processes',
      summary: `Summary of team discussion and institutional guidelines.`,
      content: `### Institutional Process Overview\n${transcriptText.substring(0, 1500)}`,
      tags: ['process', 'overview', 'context'],
    });
  }

  return articles;
}

/**
 * Cross-link related articles across time by matching tags & category
 */
const crossLinkRelatedArticles = async (workspaceId) => {
  const query = workspaceId ? { workspace: workspaceId } : {};
  const articles = await KnowledgeArticle.find(query).limit(100);

  for (const art of articles) {
    const related = articles.filter(
      other =>
        other._id.toString() !== art._id.toString() &&
        (other.category === art.category || other.tags.some(t => art.tags.includes(t)))
    );

    art.relatedArticleIds = related.slice(0, 4).map(r => r._id);
    await art.save();
  }
};

/**
 * "Who knows about X?" Finder
 * Finds experts in the team based on authoring messages and knowledge articles about a specific topic.
 */
const findExperts = async (workspaceId, queryTopic) => {
  if (!queryTopic) return [];

  const regex = new RegExp(queryTopic, 'i');

  // Search articles
  const articleQuery = workspaceId ? { workspace: workspaceId } : {};
  const articles = await KnowledgeArticle.find({
    ...articleQuery,
    $or: [{ title: regex }, { content: regex }, { tags: regex }, { summary: regex }],
  })
    .populate('contributors.user', 'displayName username avatar email role')
    .lean();

  // Search recent messages matching topic
  const recentMessages = await Message.find({ content: regex })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('sender', 'displayName username avatar email role')
    .lean();

  const expertScores = new Map();

  // Process articles
  articles.forEach(art => {
    art.contributors.forEach(c => {
      if (c.user && c.user._id) {
        const uid = c.user._id.toString();
        const existing = expertScores.get(uid) || {
          user: c.user,
          name: c.user.displayName || c.user.username,
          score: 0,
          articlesAuthored: 0,
          messagesCount: 0,
          topics: new Set(),
          sampleQuote: art.summary || art.title,
        };

        existing.score += 25;
        existing.articlesAuthored += 1;
        art.tags.forEach(t => existing.topics.add(t));
        expertScores.set(uid, existing);
      }
    });
  });

  // Process messages
  recentMessages.forEach(m => {
    if (m.sender && m.sender._id) {
      const uid = m.sender._id.toString();
      const existing = expertScores.get(uid) || {
        user: m.sender,
        name: m.sender.displayName || m.sender.username,
        score: 0,
        articlesAuthored: 0,
        messagesCount: 0,
        topics: new Set(),
        sampleQuote: m.content.substring(0, 120),
      };

      existing.score += 10;
      existing.messagesCount += 1;
      existing.topics.add(queryTopic.toLowerCase());
      expertScores.set(uid, existing);
    }
  });

  // Convert map to sorted array
  const experts = Array.from(expertScores.values())
    .map(e => ({
      ...e,
      topics: Array.from(e.topics).slice(0, 5),
      matchPercentage: Math.min(99, Math.max(65, e.score * 3)),
    }))
    .sort((a, b) => b.score - a.score);

  return experts;
};

/**
 * Auto-deprecation Alerts Check
 * Identifies decisions or processes older than e.g. 30/60 days or with outdated context
 */
const checkDeprecationAlerts = async (workspaceId) => {
  const query = workspaceId ? { workspace: workspaceId } : {};
  const articles = await KnowledgeArticle.find(query)
    .populate('contributors.user', 'displayName username avatar')
    .sort({ createdAt: -1 });

  const now = new Date();
  const alerts = [];

  for (const article of articles) {
    const ageInDays = Math.floor((now - new Date(article.createdAt)) / (1000 * 60 * 60 * 24));

    let alertReason = '';
    if (article.isDeprecated) {
      alertReason = article.deprecationReason || 'Marked as deprecated by team.';
    } else if (ageInDays >= 30 && article.category === 'Decisions') {
      alertReason = `This decision from ${ageInDays} days ago might be outdated. Click to review or verify.`;
    } else if (ageInDays >= 60) {
      alertReason = `This ${article.category.toLowerCase()} article hasn't been verified in over 2 months.`;
    }

    if (alertReason) {
      article.deprecationAlert = alertReason;
      await article.save();
      alerts.push({
        articleId: article._id,
        title: article.title,
        category: article.category,
        ageInDays,
        alertReason,
        isDeprecated: article.isDeprecated,
        lastVerifiedAt: article.lastVerifiedAt,
      });
    }
  }

  return alerts;
};

/**
 * Search and Filter Knowledge Articles
 */
const searchArticles = async (workspaceId, { query, category, isDeprecated }) => {
  const filter = {};

  if (workspaceId) {
    filter.workspace = workspaceId;
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (typeof isDeprecated === 'boolean') {
    filter.isDeprecated = isDeprecated;
  }

  if (query && query.trim()) {
    const regex = new RegExp(query.trim(), 'i');
    filter.$or = [{ title: regex }, { content: regex }, { tags: regex }, { summary: regex }];
  }

  const articles = await KnowledgeArticle.find(filter)
    .populate('contributors.user', 'displayName username avatar')
    .populate('relatedArticleIds', 'title category summary')
    .sort({ createdAt: -1 })
    .lean();

  return articles;
};

/**
 * Verify Article as Up-to-Date
 */
const verifyArticle = async (articleId) => {
  const article = await KnowledgeArticle.findByIdAndUpdate(
    articleId,
    {
      lastVerifiedAt: new Date(),
      isDeprecated: false,
      deprecationAlert: '',
      deprecationReason: '',
    },
    { returnDocument: 'after' }
  );
  return article;
};

/**
 * Mark Article as Deprecated
 */
const deprecateArticle = async (articleId, reason) => {
  const article = await KnowledgeArticle.findByIdAndUpdate(
    articleId,
    {
      isDeprecated: true,
      deprecationReason: reason || 'Marked as outdated/deprecated by team member.',
      deprecationAlert: reason || 'Deprecated item.',
    },
    { returnDocument: 'after' }
  );
  return article;
};

/**
 * Auto-refresh Paid Tier (Simulates background job for 7-day auto-index)
 */
const autoRefreshPaidTier = async (workspaceId, userId) => {
  const quota = await getQuota(workspaceId, userId);
  if (quota.tier !== 'paid') {
    throw new Error('Auto-refresh is available exclusively on Paid Tier.');
  }

  // Find recent active conversations in workspace
  const conversations = await Conversation.find().limit(5).lean();
  let totalIndexed = 0;

  for (const convo of conversations) {
    try {
      await autoIndexConversation(convo._id, workspaceId, userId);
      totalIndexed++;
    } catch (err) {
      console.warn(`Auto-refresh skipped for conversation ${convo._id}:`, err.message);
    }
  }

  quota.lastAutoRefreshedAt = new Date();
  await quota.save();

  return {
    message: `Auto-refreshed knowledge base across ${totalIndexed} conversations.`,
    lastAutoRefreshedAt: quota.lastAutoRefreshedAt,
  };
};

module.exports = {
  getQuota,
  updateTier,
  autoIndexConversation,
  findExperts,
  checkDeprecationAlerts,
  searchArticles,
  verifyArticle,
  deprecateArticle,
  autoRefreshPaidTier,
};
