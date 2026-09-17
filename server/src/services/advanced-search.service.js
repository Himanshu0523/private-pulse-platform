/**
 * Advanced Search & Filter Service
 * MongoDB Query Builder supporting 7 search filters, autocompletion, and search history caching.
 */
const Message = require('../models/Message');
const User = require('../models/User');
const SearchQuery = require('../models/SearchQuery');
const Conversation = require('../models/Conversation');
const WorkspaceMember = require('../models/WorkspaceMember');

/**
 * Execute advanced message search with structured filters.
 */
async function searchAdvanced(userId, queryOptions = {}) {
  const startTime = Date.now();
  const {
    queryText,
    senderId,
    senderUsername,
    startDate,
    endDate,
    hasAttachment,
    attachmentType,
    hasLink,
    domain,
    mentions,
    conversationId,
    workspaceId,
    limit = 20,
    page = 1
  } = queryOptions;

  const filter = {};

  // Enforce Tenant & Conversation Isolation
  if (workspaceId) {
    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: userId });
    if (!membership) {
      const err = new Error('Access denied: You are not a member of this workspace');
      err.statusCode = 403;
      throw err;
    }
    filter.workspaceId = workspaceId;
  }

  if (conversationId) {
    const convo = await Conversation.findOne({ _id: conversationId, 'participants.user': userId });
    if (!convo) {
      const err = new Error('Access denied: You are not a participant in this conversation');
      err.statusCode = 403;
      throw err;
    }
    filter.conversation = conversationId;
  } else if (!workspaceId) {
    // Restrict global search strictly to conversations user belongs to
    const userConvos = await Conversation.find({ 'participants.user': userId }).distinct('_id');
    filter.conversation = { $in: userConvos };
  }

  // Text search filter
  if (queryText) {
    filter.$text = { $search: queryText };
  }

  // Sender filter
  if (senderId) {
    filter.sender = senderId;
  } else if (senderUsername) {
    const matchedUser = await User.findOne({ 
      $or: [{ username: senderUsername }, { email: senderUsername }] 
    }).select('_id');
    if (matchedUser) {
      filter.sender = matchedUser._id;
    }
  }

  // Date range filter
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  // Attachment filter
  if (hasAttachment === true || hasAttachment === 'true') {
    filter['attachments.0'] = { $exists: true };
  }
  if (attachmentType) {
    filter['attachments.fileType'] = new RegExp(attachmentType, 'i');
  }

  // Link filter
  if (hasLink === true || hasLink === 'true') {
    filter.text = new RegExp('https?://', 'i');
  }
  if (domain) {
    filter.text = new RegExp(`https?://([^/]+\\.)?${domain}`, 'i');
  }

  // Mentions filter
  if (mentions) {
    filter.mentions = mentions;
  }

  const skip = (page - 1) * limit;

  const [messages, totalCount] = await Promise.all([
    Message.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('sender', 'displayName username avatar email')
      .lean(),
    Message.countDocuments(filter)
  ]);

  const responseTimeMs = Date.now() - startTime;

  // Asynchronously log search query for analytics
  SearchQuery.create({
    userId,
    queryText: queryText || '[Filtered Query]',
    searchType: 'advanced',
    filters: queryOptions,
    resultsCount: totalCount,
    responseTimeMs
  }).catch(err => console.error('[SearchAnalytics] Failed to log search:', err));

  return {
    results: messages,
    totalCount,
    page: Number(page),
    totalPages: Math.ceil(totalCount / limit),
    responseTimeMs
  };
}

/**
 * Generate autocomplete search suggestions based on recent popular search terms and usernames.
 */
async function getSearchAutocomplete(term, userId) {
  if (!term || term.trim().length < 2) return [];

  const regex = new RegExp(`^${term}`, 'i');
  
  // Find matching usernames
  const matchingUsers = await User.find({
    $or: [{ username: regex }, { displayName: regex }]
  }).select('username displayName avatar').limit(5).lean();

  // Find popular past search queries
  const pastQueries = await SearchQuery.distinct('queryText', {
    queryText: regex
  });

  return {
    users: matchingUsers.map(u => ({
      type: 'user',
      label: `@${u.username}`,
      value: u.username,
      displayName: u.displayName
    })),
    suggestions: pastQueries.slice(0, 5).map(q => ({
      type: 'query',
      label: q,
      value: q
    }))
  };
}

module.exports = {
  searchAdvanced,
  getSearchAutocomplete
};
