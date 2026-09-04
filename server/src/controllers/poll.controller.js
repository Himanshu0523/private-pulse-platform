const Poll = require('../models/Poll');
const Conversation = require('../models/Conversation');

// ── Create a new Poll ────────────────────────────────────────────────────────
exports.createPoll = async (req, res) => {
  try {
    const { conversationId, question, options, allowMultiple, isAnonymous, endsAt } = req.body;
    const userId = req.user._id;

    if (!conversationId || !question || !options || options.length < 2) {
      return res.status(400).json({ message: 'conversationId, question, and at least 2 options are required.' });
    }

    // Verify user is a participant
    const conv = await Conversation.findById(conversationId).lean();
    if (!conv || !conv.participants.some(p => p.user.toString() === userId.toString())) {
      return res.status(403).json({ message: 'Not authorized in this conversation.' });
    }

    const poll = await Poll.create({
      conversation: conversationId,
      creator: userId,
      question: question.trim(),
      options: options.map(text => ({ text: text.trim(), votes: [] })),
      allowMultiple: !!allowMultiple,
      isAnonymous: !!isAnonymous,
      endsAt: endsAt || null,
    });

    const populated = await poll.populate('creator', 'displayName username avatarUrl');
    res.status(201).json(populated);
  } catch (err) {
    console.error('createPoll error:', err);
    res.status(500).json({ message: 'Failed to create poll.' });
  }
};

// ── Get all polls in a conversation ─────────────────────────────────────────
exports.getPollsByConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const polls = await Poll.find({ conversation: conversationId })
      .sort({ createdAt: -1 })
      .populate('creator', 'displayName username avatarUrl')
      .lean({ virtuals: true });

    res.json(polls);
  } catch (err) {
    console.error('getPollsByConversation error:', err);
    res.status(500).json({ message: 'Failed to fetch polls.' });
  }
};

// ── Get a single poll ────────────────────────────────────────────────────────
exports.getPoll = async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.pollId)
      .populate('creator', 'displayName username avatarUrl')
      .lean({ virtuals: true });

    if (!poll) return res.status(404).json({ message: 'Poll not found.' });
    res.json(poll);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch poll.' });
  }
};

// ── Vote on a poll ────────────────────────────────────────────────────────────
exports.vote = async (req, res) => {
  try {
    const { pollId } = req.params;
    const { optionIds } = req.body; // array of option _ids
    const userId = req.user._id;

    const poll = await Poll.findById(pollId);
    if (!poll) return res.status(404).json({ message: 'Poll not found.' });
    if (poll.isClosed) return res.status(400).json({ message: 'This poll is closed.' });
    if (poll.endsAt && new Date() > poll.endsAt) {
      poll.isClosed = true;
      await poll.save();
      return res.status(400).json({ message: 'This poll has expired.' });
    }

    // Verify user is in the conversation
    const conv = await Conversation.findById(poll.conversation).lean();
    if (!conv || !conv.participants.some(p => p.user.toString() === userId.toString())) {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    // Clear existing votes by this user across all options
    poll.options.forEach(opt => {
      opt.votes = opt.votes.filter(v => v.toString() !== userId.toString());
    });

    // Cast new votes
    const ids = Array.isArray(optionIds) ? optionIds : [optionIds];
    const toVote = poll.allowMultiple ? ids : [ids[0]]; // enforce single if not multiple

    toVote.forEach(optId => {
      const opt = poll.options.id(optId);
      if (opt) opt.votes.push(userId);
    });

    await poll.save();

    // Return the poll with populated creator
    const updated = await Poll.findById(pollId)
      .populate('creator', 'displayName username avatarUrl')
      .lean({ virtuals: true });

    res.json(updated);
  } catch (err) {
    console.error('vote error:', err);
    res.status(500).json({ message: 'Failed to record vote.' });
  }
};

// ── Close a poll (creator only) ───────────────────────────────────────────────
exports.closePoll = async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.pollId);
    if (!poll) return res.status(404).json({ message: 'Poll not found.' });
    if (poll.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the poll creator can close it.' });
    }

    poll.isClosed = true;
    await poll.save();
    res.json({ message: 'Poll closed.', poll });
  } catch (err) {
    res.status(500).json({ message: 'Failed to close poll.' });
  }
};
