import React from 'react';
import PreviewSkeleton from './PreviewSkeleton';
import PreviewError from './PreviewError';
import GitHubPreview from './GitHubPreview';
import YouTubePreview from './YouTubePreview';
import FigmaPreview from './FigmaPreview';
import JiraPreview from './JiraPreview';
import GenericPreview from './GenericPreview';
import useMessagePreview from '../../hooks/useMessagePreview';

const platformComponents = {
  GitHub: GitHubPreview,
  github: GitHubPreview,
  YouTube: YouTubePreview,
  youtube: YouTubePreview,
  Figma: FigmaPreview,
  figma: FigmaPreview,
  Jira: JiraPreview,
  jira: JiraPreview,
  generic: GenericPreview,
};

const PreviewCard = ({ message, decryptedText }) => {
  const { preview } = useMessagePreview(message, decryptedText);

  if (!preview) return null;

  if (preview.status === 'PENDING' || preview.status === 'PROCESSING') {
    return <PreviewSkeleton />;
  }

  if (preview.status === 'FAILED') {
    return <PreviewError url={preview.url} messageId={message._id} />;
  }

  const PlatformComponent = platformComponents[preview.provider] || GenericPreview;
  return <PlatformComponent preview={preview} />;
};

export default React.memo(PreviewCard);
