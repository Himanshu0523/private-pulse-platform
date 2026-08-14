const Message = require('../models/Message');
const WorkspaceMember = require('../models/WorkspaceMember');
const mongoose = require('mongoose');

/**
 * POST /api/workspaces/:workspaceId/search
 *
 * Zero-Knowledge Blind Index Search.
 * The client hashes the search term client-side (HMAC-SHA-256) with the
 * workspace-specific salt and sends only the resulting hex token.
 * The server performs an exact-match lookup against the blindIndexes array
 * index — it never sees raw message text or the workspace salt.
 *
 * Body:
 *   {
 *     blindSearchHash: string,   // 64-char hex (256-bit HMAC output)
 *     searchScope: "CURRENT_WORKSPACE" | "ALL",  // optional, default CURRENT_WORKSPACE
 *     limit: number              // optional, default 20, max 50
 *   }
 *
 * Response:
 *   {
 *     results: [{ _id, ciphertext, iv, encryptedKey, keyIv, algorithm,
 *                 keyVersion, senderPublicKeyJwk, sender, conversation,
 *                 workspace, isEncrypted, createdAt }],
 *     total: number
 *   }
 */
async function blindSearch(req, res, next) {
  try {
    const { workspaceId } = req.params;
    const { blindSearchHash, searchScope = 'CURRENT_WORKSPACE', limit: rawLimit = 20 } = req.body;

    // ── 1. Input validation ────────────────────────────────────────────────
    if (!blindSearchHash || typeof blindSearchHash !== 'string') {
      return res.status(400).json({ message: 'blindSearchHash is required and must be a string.' });
    }

    // Validate it looks like a 256-bit hex string (64 chars, hex chars only)
    if (!/^[0-9a-f]{64}$/i.test(blindSearchHash)) {
      return res.status(400).json({
        message: 'blindSearchHash must be a 64-character lowercase hex string (HMAC-SHA-256 output).',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
      return res.status(400).json({ message: 'Invalid workspaceId.' });
    }

    const limit = Math.min(Math.max(1, parseInt(rawLimit, 10) || 20), 50);

    // ── 2. Authorization — caller must be a member of this workspace ────────
    const membership = await WorkspaceMember.findOne({
      workspace: new mongoose.Types.ObjectId(workspaceId),
      user: req.user._id,
    }).lean();

    if (!membership) {
      return res.status(403).json({ message: 'Access denied: you are not a member of this workspace.' });
    }

    // ── 3. Build query — exact match on the compound index ─────────────────
    // searchScope: CURRENT_WORKSPACE constrains to the workspace (default + safe).
    // The compound index { workspace: 1, blindIndexes: 1 } guarantees O(log N) performance.
    const query = {
      workspace: new mongoose.Types.ObjectId(workspaceId),
      blindIndexes: blindSearchHash.toLowerCase(),
    };

    // ── 4. Execute the blind lookup ─────────────────────────────────────────
    // Project ONLY the encrypted payload fields — never raw text (text field excluded).
    const results = await Message.find(query)
      .select(
        '_id conversation workspace sender senderType isEncrypted ciphertext ' +
        'iv encryptedKey keyIv algorithm keyVersion senderPublicKeyJwk ' +
        'type fileUrl fileMeta createdAt updatedAt'
      )
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.json({
      results,
      total: results.length,
      // Echo back the scope so the client can display context
      searchScope,
      workspaceId,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { blindSearch };
