// Barrel export for crypto utilities
export { encryptForRecipient } from './encrypt';
export { decryptFromSender } from './decrypt';
export { deriveSharedKey, importPublicKey } from './hkdf';
export {
  createAndStoreKeys,
  loadPrivateKey,
  getStoredPublicKey,
  hasStoredKeys,
} from './keyManager';

// Blind indexing — zero-knowledge search pipeline
export {
  normalizeText,
  importHmacKey,
  computeBlindHash,
  buildBlindIndexes,
  hashSearchTerm,
} from './blindIndex';

// Workspace search salt management (IndexedDB)
export {
  getOrCreateWorkspaceHmacKey,
  clearWorkspaceSalt,
} from './workspaceSearchSalt';

