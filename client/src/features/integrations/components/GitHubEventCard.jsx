import React from 'react';
import PropTypes from 'prop-types';

const providerIcons = {
  github: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  ),
};

const statusColors = {
  OPEN: { bg: '#22c55e20', text: '#22c55e', border: '#22c55e40' },
  CLOSED: { bg: '#6b728020', text: '#9ca3af', border: '#6b728040' },
  MERGED: { bg: '#a855f720', text: '#a855f7', border: '#a855f740' },
  APPROVED: { bg: '#22c55e20', text: '#22c55e', border: '#22c55e40' },
  CHANGES_REQUESTED: { bg: '#f97316 20', text: '#f97316', border: '#f9731640' },
  COMPLETED: { bg: '#3b82f620', text: '#3b82f6', border: '#3b82f640' },
  PENDING: { bg: '#eab30820', text: '#eab308', border: '#eab30840' },
  FAILED: { bg: '#ef444420', text: '#ef4444', border: '#ef444440' },
  DEFAULT: { bg: '#6b728020', text: '#9ca3af', border: '#6b728040' },
};

const eventTypeLabels = {
  'pull_request.opened': { label: 'PR Opened', icon: '🔀' },
  'pull_request.merged': { label: 'PR Merged', icon: '✅' },
  'pull_request.closed': { label: 'PR Closed', icon: '❌' },
  'pull_request.reopened': { label: 'PR Reopened', icon: '🔄' },
  'pull_request.synchronize': { label: 'PR Updated', icon: '🔄' },
  'pull_request_review.submitted': { label: 'Review', icon: '🔍' },
  'issues.opened': { label: 'Issue Opened', icon: '📌' },
  'issues.closed': { label: 'Issue Closed', icon: '✔️' },
  'issues.reopened': { label: 'Issue Reopened', icon: '🔄' },
  'push': { label: 'Push', icon: '📦' },
  'deployment.created': { label: 'Deployment', icon: '🚀' },
  'deployment_status.created': { label: 'Deploy Status', icon: '📊' },
  'ping': { label: 'Connected', icon: '🟢' },
};

const GitHubEventCard = ({ integrationMeta, createdAt }) => {
  if (!integrationMeta) return null;

  const {
    eventType,
    title,
    description,
    url,
    actor,
    status,
    repository,
  } = integrationMeta;

  const eventInfo = eventTypeLabels[eventType] || { label: eventType, icon: '🐙' };
  const statusStyle = statusColors[status] || statusColors.DEFAULT;
  const timeAgo = createdAt ? new Date(createdAt).toLocaleString() : '';

  return (
    <div style={cardStyles.container}>
      {/* Header */}
      <div style={cardStyles.header}>
        <div style={cardStyles.providerBadge}>
          <span style={cardStyles.providerIcon}>{providerIcons.github}</span>
          <span style={cardStyles.providerLabel}>GitHub</span>
        </div>
        <span style={{ ...cardStyles.eventBadge }}>
          {eventInfo.icon} {eventInfo.label}
        </span>
        {status && (
          <span
            style={{
              ...cardStyles.statusChip,
              background: statusStyle.bg,
              color: statusStyle.text,
              borderColor: statusStyle.border,
            }}
          >
            {status}
          </span>
        )}
      </div>

      {/* Title */}
      <div style={cardStyles.body}>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" style={cardStyles.titleLink}>
            {title}
          </a>
        ) : (
          <span style={cardStyles.title}>{title}</span>
        )}
        {description && (
          <p style={cardStyles.description}>{description}</p>
        )}
      </div>

      {/* Footer */}
      <div style={cardStyles.footer}>
        {actor?.username && (
          <div style={cardStyles.actor}>
            {actor.avatarUrl ? (
              <img src={actor.avatarUrl} alt={actor.username} style={cardStyles.avatar} />
            ) : (
              <div style={cardStyles.avatarFallback}>
                {actor.username[0]?.toUpperCase()}
              </div>
            )}
            <a
              href={actor.profileUrl || `https://github.com/${actor.username}`}
              target="_blank"
              rel="noopener noreferrer"
              style={cardStyles.actorName}
            >
              {actor.username}
            </a>
          </div>
        )}
        {repository && (
          <span style={cardStyles.repo}>
            📁 {repository.fullName || repository.name}
          </span>
        )}
        <span style={cardStyles.time}>{timeAgo}</span>
      </div>
    </div>
  );
};

const cardStyles = {
  container: {
    background: 'rgba(22, 27, 34, 0.85)',
    border: '1px solid rgba(48, 54, 61, 0.8)',
    borderRadius: '10px',
    padding: '12px 14px',
    maxWidth: '480px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: '13px',
    backdropFilter: 'blur(8px)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
    flexWrap: 'wrap',
  },
  providerBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    color: '#e6edf3',
    fontWeight: '600',
  },
  providerIcon: {
    color: '#e6edf3',
    display: 'flex',
    alignItems: 'center',
  },
  providerLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#e6edf3',
  },
  eventBadge: {
    fontSize: '11px',
    padding: '2px 7px',
    borderRadius: '9999px',
    background: 'rgba(88, 166, 255, 0.15)',
    color: '#58a6ff',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    fontWeight: '500',
  },
  statusChip: {
    fontSize: '11px',
    padding: '2px 7px',
    borderRadius: '9999px',
    border: '1px solid',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    marginLeft: 'auto',
  },
  body: {
    marginBottom: '10px',
  },
  titleLink: {
    color: '#58a6ff',
    fontWeight: '600',
    fontSize: '13px',
    textDecoration: 'none',
    display: 'block',
    lineHeight: '1.4',
    marginBottom: '4px',
  },
  title: {
    color: '#e6edf3',
    fontWeight: '600',
    fontSize: '13px',
    display: 'block',
    lineHeight: '1.4',
    marginBottom: '4px',
  },
  description: {
    color: '#8b949e',
    fontSize: '12px',
    lineHeight: '1.5',
    margin: '0',
    whiteSpace: 'pre-line',
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
    borderTop: '1px solid rgba(48, 54, 61, 0.6)',
    paddingTop: '8px',
  },
  actor: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
  },
  avatar: {
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  avatarFallback: {
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #58a6ff, #a855f7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '10px',
    fontWeight: '700',
    color: '#fff',
  },
  actorName: {
    color: '#8b949e',
    textDecoration: 'none',
    fontSize: '12px',
  },
  repo: {
    color: '#6e7681',
    fontSize: '11px',
  },
  time: {
    color: '#6e7681',
    fontSize: '11px',
    marginLeft: 'auto',
  },
};

GitHubEventCard.propTypes = {
  integrationMeta: PropTypes.shape({
    eventType: PropTypes.string,
    title: PropTypes.string,
    description: PropTypes.string,
    url: PropTypes.string,
    actor: PropTypes.shape({
      username: PropTypes.string,
      avatarUrl: PropTypes.string,
      profileUrl: PropTypes.string,
    }),
    status: PropTypes.string,
    repository: PropTypes.shape({
      name: PropTypes.string,
      fullName: PropTypes.string,
    }),
  }),
  createdAt: PropTypes.string,
};

export default GitHubEventCard;
