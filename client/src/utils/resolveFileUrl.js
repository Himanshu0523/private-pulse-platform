/**
 * Resolves a file URL to an absolute URL.
 * - Cloudinary URLs are already absolute (https://res.cloudinary.com/...)
 * - Legacy local uploads like `/uploads/filename` need the backend base URL prepended
 */
const API_BASE = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function resolveFileUrl(fileUrl) {
  if (!fileUrl) return null;
  // Already an absolute URL (Cloudinary, S3, etc.)
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    return fileUrl;
  }
  // Relative path from legacy local storage → prepend backend origin
  return `${API_BASE}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;
}
