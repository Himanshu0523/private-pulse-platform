const crypto = require('crypto');
const BaseAdapter = require('../core/BaseAdapter');

/**
 * GitHubAdapter — normalizes GitHub webhook events into unified NormalizedEvent shape
 * and executes outbound GitHub actions (approve PR, comment, merge PR, close issue).
 */
class GitHubAdapter extends BaseAdapter {
  constructor() {
    super();
    this.provider = 'github';
    this.supportedEvents = [
      'pull_request.opened',
      'pull_request.closed',
      'pull_request.merged',
      'pull_request.reopened',
      'pull_request.synchronize',
      'pull_request_review.submitted',
      'issues.opened',
      'issues.closed',
      'issues.reopened',
      'push',
      'deployment.created',
      'deployment_status.created',
      'ping',
    ];
    this.supportedActions = [
      'approve_pr',
      'comment_pr',
      'merge_pr',
      'close_issue',
      'create_issue_comment',
    ];

    this._registerActions();
  }

  _registerActions() {
    const registry = require('../core/IntegrationActionRegistry');
    registry.registerAction('github', 'approve_pr', (token, res, payload) => this.approvePullRequest(token, res, payload));
    registry.registerAction('github', 'comment_pr', (token, res, payload) => this.commentPullRequest(token, res, payload));
    registry.registerAction('github', 'merge_pr', (token, res, payload) => this.mergePullRequest(token, res, payload));
    registry.registerAction('github', 'close_issue', (token, res, payload) => this.closeIssue(token, res, payload));
  }

  // ─── Outbound Action Executors ──────────────────────────────────────────

  async approvePullRequest(accessToken, resource, payload = {}) {
    const { owner, repo, pullNumber } = resource;
    const { comment } = payload;

    if (!accessToken || accessToken.startsWith('mock_')) {
      return { success: true, state: 'APPROVED', pullNumber, owner, repo, mocked: true };
    }

    const axios = require('axios');
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}/reviews`;
    const res = await axios.post(url, {
      event: 'APPROVE',
      body: comment || 'Approved via Pulse Platform',
    }, {
      headers: {
        Authorization: `token ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Pulse-Platform',
      },
    });

    return { success: true, state: res.data?.state || 'APPROVED', pullNumber, owner, repo, id: res.data?.id };
  }

  async commentPullRequest(accessToken, resource, payload = {}) {
    const { owner, repo, pullNumber, issueNumber } = resource;
    const number = pullNumber || issueNumber;
    const { comment } = payload;

    if (!accessToken || accessToken.startsWith('mock_')) {
      return { success: true, commentId: 1001, number, owner, repo, mocked: true };
    }

    const axios = require('axios');
    const url = `https://api.github.com/repos/${owner}/${repo}/issues/${number}/comments`;
    const res = await axios.post(url, {
      body: comment || 'Commented via Pulse Platform',
    }, {
      headers: {
        Authorization: `token ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Pulse-Platform',
      },
    });

    return { success: true, commentId: res.data?.id, number, owner, repo };
  }

  async mergePullRequest(accessToken, resource, payload = {}) {
    const { owner, repo, pullNumber } = resource;
    const { commitTitle } = payload;

    if (!accessToken || accessToken.startsWith('mock_')) {
      return { success: true, merged: true, pullNumber, owner, repo, mocked: true };
    }

    const axios = require('axios');
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}/merge`;
    const res = await axios.put(url, {
      commit_title: commitTitle || `Merged PR #${pullNumber} via Pulse Platform`,
    }, {
      headers: {
        Authorization: `token ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Pulse-Platform',
      },
    });

    return { success: true, merged: res.data?.merged, sha: res.data?.sha, pullNumber, owner, repo };
  }

  async closeIssue(accessToken, resource) {
    const { owner, repo, issueNumber } = resource;

    if (!accessToken || accessToken.startsWith('mock_')) {
      return { success: true, state: 'closed', issueNumber, owner, repo, mocked: true };
    }

    const axios = require('axios');
    const url = `https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}`;
    const res = await axios.patch(url, {
      state: 'closed',
    }, {
      headers: {
        Authorization: `token ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Pulse-Platform',
      },
    });

    return { success: true, state: res.data?.state, issueNumber, owner, repo };
  }

  /**
   * Verify HMAC-SHA256 webhook signature from GitHub.
   */
  verifyWebhook(rawBody, signature, secret) {
    if (!signature || !secret) return false;
    const expected = 'sha256=' + crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');
    try {
      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length) return false;
      return crypto.timingSafeEqual(sigBuf, expBuf);
    } catch {
      return false;
    }
  }

  /**
   * Parse GitHub webhook headers into a structured descriptor.
   */
  parseWebhook(body, headers) {
    const githubEvent = headers['x-github-event'] || '';
    const action = body.action ? `${githubEvent}.${body.action}` : githubEvent;

    return {
      source: 'github',
      eventType: action,
      externalEventId: headers['x-github-delivery'] || `gh-${Date.now()}`,
      metadata: {
        headers: {
          event: githubEvent,
          deliveryId: headers['x-github-delivery'],
          userAgent: headers['user-agent'],
        },
        ipAddress: '',
        deliveryAttempt: 1,
      },
    };
  }

  /**
   * Normalize a raw GitHub webhook payload into unified NormalizedEvent shape.
   */
  normalizeEvent(rawPayload, eventType) {
    return {
      source: 'github',
      eventType,
      externalEventId: this._extractExternalId(rawPayload, eventType),
      title: this._extractTitle(rawPayload, eventType),
      description: this._extractDescription(rawPayload, eventType),
      url: this._extractUrl(rawPayload),
      actor: this._extractActor(rawPayload),
      timestamp: this._extractTimestamp(rawPayload),
      status: this._extractStatus(rawPayload, eventType),
      resource: this._extractResource(rawPayload, eventType),
      repository: this._extractRepository(rawPayload),
    };
  }

  // ─── Private extraction helpers ──────────────────────────────────────────

  _extractExternalId(p, eventType) {
    const base = eventType.split('.')[0];
    if (p.pull_request) return `pr_${p.pull_request.id}`;
    if (p.issue) return `issue_${p.issue.id}`;
    if (p.review) return `review_${p.review.id}`;
    if (p.head_commit) return `push_${p.head_commit.id}`;
    if (p.deployment) return `deploy_${p.deployment.id}`;
    return `${base}_${Date.now()}`;
  }

  _extractTitle(p, eventType) {
    if (eventType.startsWith('pull_request_review')) {
      return `Review ${p.review?.state} on PR #${p.pull_request?.number}: ${p.pull_request?.title}`;
    }
    if (p.pull_request) {
      const action = eventType.split('.')[1] || 'updated';
      const merged = p.pull_request.merged ? 'merged' : action;
      return `PR #${p.pull_request.number} ${merged}: ${p.pull_request.title}`;
    }
    if (p.issue) {
      const action = eventType.split('.')[1] || 'updated';
      return `Issue #${p.issue.number} ${action}: ${p.issue.title}`;
    }
    if (eventType === 'push') {
      const branch = (p.ref || '').replace('refs/heads/', '');
      const msg = p.head_commit?.message?.split('\n')[0] || '';
      return `Push to ${branch}: ${msg}`;
    }
    if (p.deployment) return `Deployment #${p.deployment.id} to ${p.deployment.environment}`;
    if (eventType === 'ping') return `GitHub webhook connected for ${p.repository?.full_name || 'repo'}`;
    return eventType;
  }

  _extractDescription(p, eventType) {
    if (p.pull_request?.body) return p.pull_request.body.substring(0, 280);
    if (p.issue?.body) return p.issue.body.substring(0, 280);
    if (p.review?.body) return p.review.body?.substring(0, 280) || '';
    if (eventType === 'push' && p.commits?.length) {
      return p.commits
        .slice(0, 3)
        .map(c => `• ${c.message?.split('\n')[0]} (${c.id?.substring(0, 7)})`)
        .join('\n');
    }
    return '';
  }

  _extractUrl(p) {
    return p.pull_request?.html_url
      || p.issue?.html_url
      || p.review?.html_url
      || p.deployment?.url
      || p.compare
      || p.repository?.html_url
      || '';
  }

  _extractActor(p) {
    const sender = p.sender || {};
    return {
      username: sender.login || 'github',
      avatarUrl: sender.avatar_url || '',
      profileUrl: sender.html_url || '',
    };
  }

  _extractTimestamp(p) {
    return p.pull_request?.created_at
      || p.issue?.created_at
      || p.review?.submitted_at
      || p.head_commit?.timestamp
      || p.deployment?.created_at
      || new Date().toISOString();
  }

  _extractStatus(p, eventType) {
    if (eventType.startsWith('pull_request_review')) return (p.review?.state || 'PENDING').toUpperCase();
    if (p.pull_request) return p.pull_request.merged ? 'MERGED' : (p.pull_request.state || 'open').toUpperCase();
    if (p.issue) return (p.issue.state || 'open').toUpperCase();
    if (p.deployment_status) return (p.deployment_status.state || 'pending').toUpperCase();
    return 'COMPLETED';
  }

  _extractResource(p, eventType) {
    if (p.pull_request) return { type: 'pull_request', id: p.pull_request.id, number: p.pull_request.number };
    if (p.issue) return { type: 'issue', id: p.issue.id, number: p.issue.number };
    if (p.review) return { type: 'review', id: p.review.id };
    if (p.head_commit) return { type: 'commit', id: p.head_commit.id };
    if (p.deployment) return { type: 'deployment', id: p.deployment.id };
    return { type: eventType.split('.')[0], id: null };
  }

  _extractRepository(p) {
    if (!p.repository) return null;
    return {
      id: p.repository.id,
      name: p.repository.name,
      fullName: p.repository.full_name,
      url: p.repository.html_url,
    };
  }
}

module.exports = new GitHubAdapter();

