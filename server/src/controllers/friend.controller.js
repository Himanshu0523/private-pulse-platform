const Friend = require("../models/Friend");
const User = require("../models/User");
const notificationService = require("../services/notification.service");
const logAction = require("../utils/logAction");

/**
 * Helper: find any existing friendship record between two users regardless of order.
 * The pre-save hook swaps IDs so the smaller string is always `requester`.
 * This helper checks both orderings to be safe.
 */
const getExistingRelationship = async (userId1, userId2) => {
  return await Friend.findOne({
    $or: [
      { requester: userId1, recipient: userId2 },
      { requester: userId2, recipient: userId1 },
    ],
  });
};

// POST /friends/request
exports.sendFriendRequest = async (req, res) => {
  try {
    const { recipientId } = req.body;
    const requesterId = req.user._id;

    if (!recipientId) {
      return res
        .status(400)
        .json({ success: false, message: "Recipient ID is Required." });
    }

    if (requesterId.toString() === recipientId.toString()) {
      return res.status(400).json({
        success: false,
        message: "Cannot send request to yourself.",
      });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }

    const existing = await getExistingRelationship(requesterId, recipientId);
    if (existing) {
      if (existing.status === "accepted") {
        return res
          .status(400)
          .json({ success: false, message: "You are already friends." });
      }

      if (existing.status === "pending") {
        // After the pre-save swap, the "original requester" may be in either field.
        // If the current user is in the recipient field of the stored doc, they are the
        // one receiving the request, not sending it.
        const currentUserIsRecipient =
          existing.recipient.toString() === requesterId.toString();
        if (currentUserIsRecipient) {
          return res.status(400).json({
            success: false,
            message: "You already have a pending request from this user.",
          });
        }
        return res
          .status(400)
          .json({ success: false, message: "Friend request already sent." });
      }

      if (existing.status === "rejected" || existing.status === "blocked") {
        // Re-open as pending. Store the original requester correctly
        existing.status = "pending";
        await existing.save();

        await notificationService.createNotification({
          recipient: recipientId,
          type: "friend_request",
          referenceId: existing._id,
          from: requesterId,
          io: req.io,
        });

        await logAction(
          req.user._id,
          "SEND_FRIEND_REQUEST_RESENT",
          req,
          { recipientId },
          true
        );

        return res.status(200).json({
          success: true,
          message: "Friend request re-sent successfully.",
          request: existing,
        });
      }
    }

    const friendRequest = await Friend.create({
      requester: requesterId,
      recipient: recipientId,
      status: "pending",
    });

    await notificationService.createNotification({
      recipient: recipientId,
      type: "friend_request",
      referenceId: friendRequest._id,
      from: requesterId,
      io: req.io,
    });

    const populated = await Friend.findById(friendRequest._id).populate(
      "requester",
      "displayName email avatar"
    );

    if (req.io) {
      req.io.to(`user:${recipientId}`).emit("friend-request", {
        request: populated,
      });
    }

    await logAction(
      req.user._id,
      "SEND_FRIEND_REQUEST",
      req,
      { recipientId },
      true
    );

    return res.status(201).json({
      success: true,
      message: "Friend request sent.",
      request: populated,
    });
  } catch (error) {
    console.error("Send Friend Request Error:", error);
    try {
      await logAction(
        req.user?._id,
        "SEND_FRIEND_REQUEST",
        req,
        { recipientId: req.body?.recipientId },
        false
      );
    } catch (logErr) {
      console.error("Logging failed:", logErr);
    }
    return res.status(500).json({ success: false, message: error.message, stack: error.stack });
  }
};

// POST /friends/accept
exports.acceptFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const userId = req.user._id;

    if (!requestId) {
      return res
        .status(400)
        .json({ success: false, message: "Request ID is required." });
    }

    const friendRequest = await Friend.findById(requestId)
      .populate("requester", "displayName email avatar")
      .populate("recipient", "displayName email avatar");

    if (!friendRequest) {
      return res.status(404).json({
        success: false,
        message: "Friend request not found.",
      });
    }

    // The "recipient" in the DB is the person who should accept.
    // After the pre-save swap, the recipient field holds the larger ObjectId string.
    // We must allow EITHER field owner to accept (whichever is NOT the original sender).
    // Since we can't reliably determine "original sender" after swap, check both fields.
    const userIsRequester =
      friendRequest.requester._id.toString() === userId.toString();
    const userIsRecipient =
      friendRequest.recipient._id.toString() === userId.toString();

    if (!userIsRequester && !userIsRecipient) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to accept this request.",
      });
    }

    // Only the recipient (person who RECEIVED the request) should accept it.
    // Since the pre-save swap means "requester" is always the lower ID, we cannot
    // definitively know who sent it from the DB alone. Check the recipient field:
    if (friendRequest.recipient._id.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the recipient of the request can accept it.",
      });
    }

    if (friendRequest.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This request is not pending.",
      });
    }

    friendRequest.status = "accepted";
    await friendRequest.save();

    await notificationService.createNotification({
      recipient: friendRequest.requester._id,
      type: "friend_accepted",
      referenceId: friendRequest._id,
      from: userId,
      io: req.io,
    });

    if (req.io) {
      req.io
        .to(`user:${friendRequest.requester._id.toString()}`)
        .emit("friend-accepted", {
          friendship: friendRequest,
        });
    }

    await logAction(
      req.user._id,
      "ACCEPT_FRIEND_REQUEST",
      req,
      { requestId },
      true
    );

    return res.status(200).json({
      success: true,
      message: "Friend request accepted.",
      friend: friendRequest,
    });
  } catch (error) {
    console.error("Accept Friend Request Error:", error);
    try {
      await logAction(
        req.user?._id,
        "ACCEPT_FRIEND_REQUEST",
        req,
        { requestId: req.body?.requestId },
        false
      );
    } catch (_) {}
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// POST /friends/reject
exports.rejectFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const userId = req.user._id;

    if (!requestId) {
      return res.status(400).json({
        success: false,
        message: "Request ID is required.",
      });
    }

    const friendRequest = await Friend.findById(requestId);
    if (!friendRequest) {
      return res.status(404).json({
        success: false,
        message: "Friend request not found.",
      });
    }

    // Only the recipient can reject
    if (friendRequest.recipient.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (friendRequest.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This request is not pending.",
      });
    }

    friendRequest.status = "rejected";
    await friendRequest.save();

    return res.status(200).json({
      success: true,
      message: "Friend request rejected.",
    });
  } catch (error) {
    console.error("Rejected Friend Request Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
    });
  }
};

// DELETE /friends/remove
exports.removeFriend = async (req, res) => {
  const { friendId } = req.body;
  try {
    const userId = req.user._id;

    if (!friendId) {
      return res
        .status(400)
        .json({ success: false, message: "Friend ID is required." });
    }

    const friendship = await Friend.findOne({
      $or: [
        { requester: userId, recipient: friendId },
        { requester: friendId, recipient: userId },
      ],
      status: "accepted",
    });

    if (!friendship) {
      return res
        .status(404)
        .json({ success: false, message: "Friend not found." });
    }

    await friendship.deleteOne();

    await logAction(req.user._id, "REMOVE_FRIEND", req, { friendId }, true);

    return res.status(200).json({
      success: true,
      message: "Friend removed successfully.",
    });
  } catch (error) {
    console.error("Remove Friend Error:", error);
    try {
      await logAction(req.user?._id, "REMOVE_FRIEND", req, { friendId }, false);
    } catch (_) {}
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// GET /friends
exports.getFriends = async (req, res) => {
  try {
    const userId = req.user._id;

    const friendships = await Friend.find({
      $or: [{ requester: userId }, { recipient: userId }],
      status: "accepted",
    })
      .populate("requester", "displayName email avatar status bio")
      .populate("recipient", "displayName email avatar status bio")
      .lean();

    // Extract the OTHER person (not the current user)
    const friends = friendships.map((f) => {
      // Compare using toString() on both sides since f._id fields are ObjectId
      if (f.requester._id.toString() === userId.toString()) {
        return f.recipient;
      } else {
        return f.requester;
      }
    });

    return res.status(200).json({
      success: true,
      count: friends.length,
      friends,
    });
  } catch (error) {
    console.error("Get Friends Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// GET /friends/requests  — incoming pending requests
exports.getFriendRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    // After the pre-save swap, the recipient is whoever has the larger ObjectId string.
    // We cannot rely purely on the `recipient` field to know who "received" the request.
    // Find all pending records involving the current user and return those where they
    // are NOT the initiator (i.e., requests sent TO them).
    const requests = await Friend.find({
      recipient: userId,
      status: "pending",
    })
      .populate("requester", "displayName email avatar")
      .lean();

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get Friend Requests Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// GET /friends/sent  — outgoing pending requests the user sent
exports.getSentRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const requests = await Friend.find({
      requester: userId,
      status: "pending",
    })
      .populate("recipient", "displayName email avatar")
      .lean();

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get Sent Requests Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// POST /friends/cancel  — requester withdraws a pending request
exports.cancelRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const userId = req.user._id;

    if (!requestId)
      return res.status(400).json({
        success: false,
        message: "Request ID required.",
      });

    const friendRequest = await Friend.findById(requestId);
    if (!friendRequest)
      return res.status(404).json({
        success: false,
        message: "Request not found.",
      });

    // Due to the pre-save swap the original requester might end up in either field.
    // Allow cancellation if the user appears in EITHER field (they are a participant).
    const userIsRequester =
      friendRequest.requester.toString() === userId.toString();
    const userIsRecipient =
      friendRequest.recipient.toString() === userId.toString();

    if (!userIsRequester && !userIsRecipient) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (friendRequest.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be cancelled.",
      });
    }

    await friendRequest.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Friend request cancelled.",
    });
  } catch (error) {
    console.error("Cancel Friend Request Error: ", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
    });
  }
};

// POST /friends/block
exports.blockUser = async (req, res) => {
  const { userId: blockUserId } = req.body;
  try {
    const currentUserId = req.user._id;

    if (!blockUserId)
      return res
        .status(400)
        .json({ success: false, message: "User ID to block is required." });
    if (currentUserId.toString() === blockUserId)
      return res
        .status(400)
        .json({ success: false, message: "Cannot block yourself." });

    const userToBlock = await User.findById(blockUserId);
    if (!userToBlock)
      return res
        .status(404)
        .json({ success: false, message: "User not found." });

    let relationship = await getExistingRelationship(
      currentUserId,
      blockUserId
    );

    if (relationship) {
      if (relationship.status === "blocked") {
        return res
          .status(400)
          .json({ success: false, message: "User already blocked." });
      }
      relationship.status = "blocked";
      await relationship.save();
    } else {
      relationship = await Friend.create({
        requester: currentUserId,
        recipient: blockUserId,
        status: "blocked",
      });
    }

    await logAction(req.user._id, "BLOCK_USER", req, { blockUserId }, true);
    return res.status(200).json({
      success: true,
      message: "User blocked.",
    });
  } catch (error) {
    console.error("Block User Error:", error);
    // blockUserId is now in scope via destructuring at function top level
    try {
      await logAction(req.user?._id, "BLOCK_USER", req, { blockUserId }, false);
    } catch (_) {}
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// GET /friends/blocked
exports.getBlockedUsers = async (req, res) => {
  try {
    const userId = req.user._id;
    const blocked = await Friend.find({ requester: userId, status: "blocked" })
      .populate("recipient", "displayName email avatar status")
      .lean();
    const blockedUsers = blocked.map((b) => b.recipient);
    return res
      .status(200)
      .json({ success: true, count: blockedUsers.length, blockedUsers });
  } catch (error) {
    console.error("Get Blocked Users Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// POST /friends/unblock
exports.unblockUser = async (req, res) => {
  try {
    const { userId: unblockUserId } = req.body;
    const currentUserId = req.user._id;
    if (!unblockUserId)
      return res
        .status(400)
        .json({ success: false, message: "User ID required." });
    const relationship = await getExistingRelationship(
      currentUserId,
      unblockUserId
    );
    if (!relationship || relationship.status !== "blocked")
      return res
        .status(404)
        .json({ success: false, message: "User is not blocked." });
    await relationship.deleteOne();
    await logAction(
      req.user._id,
      "UNBLOCK_USER",
      req,
      { unblockUserId },
      true
    );
    return res.status(200).json({ success: true, message: "User unblocked." });
  } catch (error) {
    console.error("Unblock User Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

// GET /friends/recommendations — friends-of-friends algorithm
exports.getRecommendations = async (req, res) => {
  try {
    const userId = req.user._id;

    const myFriendships = await Friend.find({
      $or: [{ requester: userId }, { recipient: userId }],
      status: "accepted",
    }).lean();

    const myFriendIds = myFriendships.map((f) =>
      f.requester.toString() === userId.toString()
        ? f.recipient.toString()
        : f.requester.toString()
    );

    // Exclude everyone already connected (any relationship status)
    const myAllRelationships = await Friend.find({
      $or: [{ requester: userId }, { recipient: userId }],
    }).lean();

    const excludedIds = new Set(
      myAllRelationships.map((f) =>
        f.requester.toString() === userId.toString()
          ? f.recipient.toString()
          : f.requester.toString()
      )
    );
    excludedIds.add(userId.toString());

    // Tally mutual friend counts
    const mutualCounts = {};
    if (myFriendIds.length > 0) {
      const fof = await Friend.find({
        $or: [
          { requester: { $in: myFriendIds } },
          { recipient: { $in: myFriendIds } },
        ],
        status: "accepted",
      }).lean();

      for (const f of fof) {
        const a = f.requester.toString();
        const b = f.recipient.toString();
        if (myFriendIds.includes(a) && !excludedIds.has(b))
          mutualCounts[b] = (mutualCounts[b] || 0) + 1;
        if (myFriendIds.includes(b) && !excludedIds.has(a))
          mutualCounts[a] = (mutualCounts[a] || 0) + 1;
      }
    }

    const recommendedIds = Object.entries(mutualCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([id]) => id);

    const randomPad = 10 - recommendedIds.length;
    const randomUsers =
      randomPad > 0
        ? await User.find({
            _id: { $nin: [...excludedIds, ...recommendedIds] },
          })
            .select("displayName email avatar status bio")
            .limit(randomPad)
            .lean()
        : [];

    const mainRecs = await User.find({ _id: { $in: recommendedIds } })
      .select("displayName email avatar status bio")
      .lean();

    return res.status(200).json({
      success: true,
      recommendations: [
        ...mainRecs.map((u) => ({
          ...u,
          mutualFriends: mutualCounts[u._id.toString()] || 0,
        })),
        ...randomUsers.map((u) => ({ ...u, mutualFriends: 0 })),
      ],
    });
  } catch (error) {
    console.error("Get Recommendations Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};
