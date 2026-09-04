const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const crypto = require('crypto');

/**
 * Handle incoming GitHub Webhooks
 * Route: POST /api/webhooks/github/:conversationId
 */
exports.handleGithubWebhook = async (req, res) => {
  try {
    const { conversationId } = req.params;

    // Validate conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found for webhook target.' });
    }

    const event = req.headers['x-github-event'];
    const payload = req.body;

    if (!payload) {
      return res.status(400).json({ message: 'Invalid payload' });
    }

    let summaryText = '';
    let eventTitle = '';

    if (event === 'push') {
      const repo = payload.repository?.full_name || 'Repository';
      const branch = payload.ref ? payload.ref.replace('refs/heads/', '') : 'main';
      const pusher = payload.pusher?.name || payload.sender?.login || 'Someone';
      const commits = payload.commits || [];
      const commitCount = commits.length;

      eventTitle = `🐙 GitHub Push to ${repo}:${branch}`;
      summaryText = `**${pusher}** pushed **${commitCount} commit${commitCount !== 1 ? 's' : ''}** to \`${branch}\` in [${repo}](${payload.repository?.html_url})\n\n`;
      commits.slice(0, 5).forEach(c => {
        const shortHash = c.id ? c.id.substring(0, 7) : '';
        const msg = c.message ? c.message.split('\n')[0] : '';
        summaryText += `- [\`${shortHash}\`](${c.url}) ${msg} — *${c.author?.name}*\n`;
      });
      if (commitCount > 5) {
        summaryText += `*...and ${commitCount - 5} more commits.*`;
      }
    } else if (event === 'pull_request') {
      const action = payload.action; // opened, closed, merged, reopened
      const pr = payload.pull_request || {};
      const repo = payload.repository?.full_name || 'Repository';
      const isMerged = action === 'closed' && pr.merged;

      eventTitle = `🔀 GitHub PR #${pr.number} ${isMerged ? 'Merged' : action}`;
      summaryText = `**${pr.user?.login}** ${isMerged ? 'merged' : action} Pull Request [**#${pr.number} ${pr.title}**](${pr.html_url}) in **${repo}**\n\n> ${pr.body ? pr.body.slice(0, 150) + '...' : 'No description'}`;
    } else if (event === 'issues') {
      const action = payload.action;
      const issue = payload.issue || {};
      const repo = payload.repository?.full_name || 'Repository';

      eventTitle = `📌 GitHub Issue #${issue.number} ${action}`;
      summaryText = `**${payload.sender?.login}** ${action} issue [**#${issue.number} ${issue.title}**](${issue.html_url}) in **${repo}**`;
    } else if (event === 'ping') {
      eventTitle = '🟢 GitHub Webhook Connected';
      summaryText = `GitHub webhook configured successfully for **${payload.repository?.full_name || 'repo'}**.`;
    } else {
      eventTitle = `🐙 GitHub Event: ${event}`;
      summaryText = `Event \`${event}\` triggered by **${payload.sender?.login || 'GitHub'}**.`;
    }

    // Post system message to the target conversation
    const message = await Message.create({
      conversation: conversationId,
      senderType: 'SYSTEM',
      type: 'system',
      text: `${eventTitle}\n\n${summaryText}`,
    });

    // Broadcast over Socket.IO if io is attached
    if (req.io) {
      req.io.to(conversationId.toString()).emit('message', message);
    }

    return res.status(200).json({ success: true, messageId: message._id });
  } catch (err) {
    console.error('GitHub Webhook Error:', err);
    return res.status(500).json({ message: 'Error processing GitHub webhook', error: err.message });
  }
};

/**
 * Handle incoming Jira Webhooks
 * Route: POST /api/webhooks/jira/:conversationId
 */
exports.handleJiraWebhook = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found for webhook target.' });
    }

    const payload = req.body;
    const event = payload.webhookEvent || 'jira_event';
    const issue = payload.issue || {};
    const user = payload.user?.displayName || 'Jira User';
    const issueKey = issue.key || 'JIRA';
    const summary = issue.fields?.summary || '';
    const status = issue.fields?.status?.name || '';

    let eventTitle = `🔷 Jira Update: ${issueKey}`;
    let summaryText = `**${user}** updated issue [**${issueKey}: ${summary}**](${issue.self || '#'})\nStatus: \`${status}\``;

    if (event === 'jira:issue_created') {
      eventTitle = `🔷 Jira Issue Created: ${issueKey}`;
      summaryText = `**${user}** created issue [**${issueKey}: ${summary}**](${issue.self || '#'})\nPriority: \`${issue.fields?.priority?.name || 'Medium'}\``;
    } else if (event === 'jira:issue_updated') {
      const changelog = payload.changelog?.items || [];
      const statusChange = changelog.find(item => item.field === 'status');
      if (statusChange) {
        summaryText += `\nTransition: \`${statusChange.fromString}\` ➔ \`${statusChange.toString}\``;
      }
    }

    const message = await Message.create({
      conversation: conversationId,
      senderType: 'SYSTEM',
      type: 'system',
      text: `${eventTitle}\n\n${summaryText}`,
    });

    if (req.io) {
      req.io.to(conversationId.toString()).emit('message', message);
    }

    return res.status(200).json({ success: true, messageId: message._id });
  } catch (err) {
    console.error('Jira Webhook Error:', err);
    return res.status(500).json({ message: 'Error processing Jira webhook', error: err.message });
  }
};
