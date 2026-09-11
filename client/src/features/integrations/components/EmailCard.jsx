import React, { useState } from 'react';

/**
 * EmailCard — Rich card for displaying inbound emails in the chat.
 * Rendered when message.integrationMeta.provider === 'email'.
 */
const EmailCard = ({ integrationMeta }) => {
  const [expanded, setExpanded] = useState(false);

  if (!integrationMeta) return null;

  const {
    title: subject,
    description: bodyPreview,
    actor,
    status,
    emailMeta,
  } = integrationMeta;

  const senderName = actor?.username || emailMeta?.fromName || 'Unknown Sender';
  const senderEmail = emailMeta?.from || actor?.profileUrl?.replace('mailto:', '') || '';
  const avatarUrl = actor?.avatarUrl || '';
  const attachmentCount = emailMeta?.attachmentCount || 0;
  const spfResult = emailMeta?.spfResult || 'none';
  const dkimResult = emailMeta?.dkimResult || 'none';
  const timestamp = integrationMeta.timestamp;
  const htmlBody = emailMeta?.htmlBody || '';

  const getVerificationColor = (result) => {
    if (result === 'pass') return '#22c55e';
    if (result === 'fail') return '#ef4444';
    return '#94a3b8';
  };

  const getVerificationIcon = (result) => {
    if (result === 'pass') return '✓';
    if (result === 'fail') return '✗';
    return '?';
  };

  return (
    <div style={styles.card}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.iconContainer}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <span style={styles.providerLabel}>Email</span>
        </div>
        <div style={styles.headerRight}>
          {/* Verification badges */}
          <span
            style={{
              ...styles.badge,
              color: getVerificationColor(spfResult),
              borderColor: getVerificationColor(spfResult),
            }}
            title={`SPF: ${spfResult}`}
          >
            {getVerificationIcon(spfResult)} SPF
          </span>
          <span
            style={{
              ...styles.badge,
              color: getVerificationColor(dkimResult),
              borderColor: getVerificationColor(dkimResult),
            }}
            title={`DKIM: ${dkimResult}`}
          >
            {getVerificationIcon(dkimResult)} DKIM
          </span>
        </div>
      </div>

      {/* Sender Info */}
      <div style={styles.senderRow}>
        <img
          src={avatarUrl}
          alt={senderName}
          style={styles.avatar}
          onError={(e) => {
            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(senderName)}&background=6366f1&color=fff&size=32`;
          }}
        />
        <div style={styles.senderInfo}>
          <span style={styles.senderName}>{senderName}</span>
          <span style={styles.senderEmail}>{senderEmail}</span>
        </div>
        {timestamp && (
          <span style={styles.timestamp}>
            {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {/* Subject */}
      <div style={styles.subject}>{subject || '(no subject)'}</div>

      {/* Body Preview */}
      <div style={styles.bodyContainer}>
        {expanded && htmlBody ? (
          <div
            style={styles.htmlBody}
            dangerouslySetInnerHTML={{ __html: htmlBody }}
          />
        ) : (
          <p style={styles.bodyPreview}>
            {bodyPreview || 'No content'}
          </p>
        )}
        {(htmlBody || (bodyPreview && bodyPreview.length > 100)) && (
          <button
            style={styles.expandBtn}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Show less' : 'Show full email'}
          </button>
        )}
      </div>

      {/* Footer */}
      <div style={styles.footer}>
        {attachmentCount > 0 && (
          <span style={styles.attachmentBadge}>
            📎 {attachmentCount} attachment{attachmentCount !== 1 ? 's' : ''}
          </span>
        )}
        <span style={styles.statusChip}>
          {status || 'RECEIVED'}
        </span>
      </div>
    </div>
  );
};

const styles = {
  card: {
    background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
    borderRadius: '12px',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    padding: '16px',
    maxWidth: '440px',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    color: '#e2e8f0',
    boxShadow: '0 4px 16px rgba(99, 102, 241, 0.15)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
    paddingBottom: '8px',
    borderBottom: '1px solid rgba(139, 92, 246, 0.2)',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  iconContainer: {
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    background: 'rgba(139, 92, 246, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerLabel: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#a78bfa',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  headerRight: {
    display: 'flex',
    gap: '6px',
  },
  badge: {
    fontSize: '10px',
    fontWeight: 600,
    padding: '2px 6px',
    borderRadius: '4px',
    border: '1px solid',
    background: 'rgba(0,0,0,0.2)',
  },
  senderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '10px',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    border: '2px solid rgba(139, 92, 246, 0.4)',
  },
  senderInfo: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minWidth: 0,
  },
  senderName: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#f1f5f9',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  senderEmail: {
    fontSize: '11px',
    color: '#94a3b8',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  timestamp: {
    fontSize: '11px',
    color: '#64748b',
    whiteSpace: 'nowrap',
  },
  subject: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#f8fafc',
    marginBottom: '8px',
    lineHeight: 1.3,
  },
  bodyContainer: {
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '8px',
    padding: '10px',
    marginBottom: '10px',
  },
  bodyPreview: {
    fontSize: '12px',
    color: '#cbd5e1',
    lineHeight: 1.5,
    margin: 0,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  htmlBody: {
    fontSize: '12px',
    color: '#cbd5e1',
    lineHeight: 1.5,
    maxHeight: '300px',
    overflow: 'auto',
  },
  expandBtn: {
    background: 'none',
    border: 'none',
    color: '#8b5cf6',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
    padding: '4px 0',
    marginTop: '6px',
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attachmentBadge: {
    fontSize: '11px',
    color: '#94a3b8',
    background: 'rgba(148, 163, 184, 0.15)',
    padding: '3px 8px',
    borderRadius: '4px',
  },
  statusChip: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#22c55e',
    background: 'rgba(34, 197, 94, 0.15)',
    padding: '3px 8px',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
};

export default EmailCard;
