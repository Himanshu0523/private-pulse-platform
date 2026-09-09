import React, { lazy, Suspense } from 'react';
import PropTypes from 'prop-types';

const GitHubEventCard = lazy(() => import('./GitHubEventCard'));

/**
 * IntegrationEventMessage — renders inside the chat message list
 * when message.senderType === 'INTEGRATION'.
 *
 * Uses the denormalized integrationMeta directly from the message object
 * (no extra fetch required for initial render).
 */
const IntegrationEventMessage = ({ message }) => {
  const meta = message?.integrationMeta;
  const provider = meta?.provider || 'unknown';
  const createdAt = message?.createdAt;

  if (!meta) return null;

  return (
    <div style={wrapperStyles.outer}>
      <div style={wrapperStyles.label}>
        <span style={wrapperStyles.labelDot} />
        Integration Event
      </div>
      <Suspense fallback={<SkeletonCard />}>
        {provider === 'github' ? (
          <GitHubEventCard integrationMeta={meta} createdAt={createdAt} />
        ) : (
          <GenericEventCard meta={meta} createdAt={createdAt} />
        )}
      </Suspense>
    </div>
  );
};

/**
 * Fallback card for unknown/future providers.
 */
const GenericEventCard = ({ meta, createdAt }) => (
  <div style={genericStyles.card}>
    <span style={genericStyles.provider}>{meta.provider?.toUpperCase() || 'INTEGRATION'}</span>
    <span style={genericStyles.eventType}>{meta.eventType}</span>
    {meta.title && <div style={genericStyles.title}>{meta.title}</div>}
    {meta.url && (
      <a href={meta.url} target="_blank" rel="noopener noreferrer" style={genericStyles.link}>
        View ↗
      </a>
    )}
    {createdAt && (
      <div style={genericStyles.time}>{new Date(createdAt).toLocaleString()}</div>
    )}
  </div>
);

/**
 * Skeleton placeholder while GitHubEventCard lazy loads.
 */
const SkeletonCard = () => (
  <div style={skeletonStyles.card}>
    <div style={{ ...skeletonStyles.line, width: '40%' }} />
    <div style={{ ...skeletonStyles.line, width: '85%', marginTop: '8px' }} />
    <div style={{ ...skeletonStyles.line, width: '65%', marginTop: '6px' }} />
    <div style={{ ...skeletonStyles.line, width: '30%', marginTop: '12px', height: '12px' }} />
  </div>
);

const wrapperStyles = {
  outer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    maxWidth: '500px',
  },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '11px',
    color: '#6e7681',
    fontWeight: '500',
    letterSpacing: '0.03em',
    textTransform: 'uppercase',
  },
  labelDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: '#58a6ff',
    flexShrink: 0,
  },
};

const genericStyles = {
  card: {
    background: 'rgba(30, 35, 45, 0.7)',
    border: '1px solid rgba(80, 90, 110, 0.4)',
    borderRadius: '8px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  provider: {
    fontSize: '10px',
    fontWeight: '700',
    color: '#8b949e',
    letterSpacing: '0.06em',
  },
  eventType: {
    fontSize: '11px',
    color: '#58a6ff',
  },
  title: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#e6edf3',
    marginTop: '2px',
  },
  link: {
    fontSize: '12px',
    color: '#58a6ff',
    textDecoration: 'none',
    marginTop: '6px',
    display: 'inline-block',
  },
  time: {
    fontSize: '11px',
    color: '#6e7681',
    marginTop: '6px',
  },
};

const skeletonStyles = {
  card: {
    background: 'rgba(22, 27, 34, 0.5)',
    border: '1px solid rgba(48, 54, 61, 0.4)',
    borderRadius: '10px',
    padding: '14px',
    maxWidth: '480px',
  },
  line: {
    height: '14px',
    borderRadius: '4px',
    background: 'linear-gradient(90deg, rgba(48,54,61,0.4) 25%, rgba(70,78,86,0.5) 50%, rgba(48,54,61,0.4) 75%)',
    backgroundSize: '200% 100%',
    animation: 'pulse 1.6s ease-in-out infinite',
  },
};

IntegrationEventMessage.propTypes = {
  message: PropTypes.shape({
    senderType: PropTypes.string,
    integrationMeta: PropTypes.object,
    createdAt: PropTypes.string,
  }),
};

export default IntegrationEventMessage;
