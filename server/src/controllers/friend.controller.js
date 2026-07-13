const Friend = require ('../models/Friend');
const User = require ('../models/User');
const notificationService = require ('../services/notification.service');
const logAction = require('../utils/logAction');

const getExistingRelationship = async (userId1, userId2) => {
  return await Friend.findOne ({
    $or: [
      {
        requester: userId1,
        recipient: userId2,
      },
      {
        requester: userId2,
        recipient: userId1,
      },
    ],
  });
};

exports.sendFriendRequest = async (req, res) => {
  try {
    const {recipientId} = req.body;
    const requesterId = req.user.id;

    await logAction (req.user.id, 'SEND_FRIEND_REQUEST', req, { recipientId }, true);
    if (!recipientId) {
      return res
        .status (400)
        .json ({success: false, message: 'Recipient ID is Required.'});
    }

    if (requesterId === recipientId) {
      return res.status (400).json ({
        success: false,
        message: 'Cannot send request to yourself.',
      });
    }

    // Check if recipient exists
    const recipient = await User.findById (recipientId);
    if (!recipient) {
      return res
        .status (404)
        .json ({success: false, message: 'User not found.'});
    }

    const existing = await getExistingRelationship (requesterId, recipientId);
    if (existing) {
      if (existing.status === 'accepted') {
        return res
          .status (400)
          .json ({success: false, message: 'You are already friends.'});
      }

      if (existing.status === 'pending') {
        // CHeck if current user is recipient and other send req
        if (existing.recipient.toString () === requesterId) {
          return res.status (400).json ({
            success: false,
            message: 'You are already have a pending request from this user.',
          });
        } else {
          return res.status (400).json ({
            success: false,
            message: 'Friend request already send.',
          });
        }
      }

      if (existing.status === 'rejected' || existing.status === 'blocked') {
        // Allow re-request only after a few day time? We'll allow but update the existing record.
        // Update the existing record to pending again.

        existing.status = 'pending';
        await existing.save ();

        await notificationService.createNotification ({
          recipient: recipientId,
          type: 'friend_request',
          referenceId: existing._id,
          from: requesterId,
          io: req.io,
        });

        return res.status (200).json ({
          success: true,
          message: 'Friend request re-sent successfully.',
          request: existing,
        });
      }
    }

    // Create new friend request
    const friendRequest = await Friend.create ({
      requester: requesterId,
      recipient: recipientId,
      status: 'pending',
    });

    // Trigger Notification
    await notificationService.createNotification ({
      recipient: recipientId,
      type: 'friend_request',
      referenceId: friendRequest._id,
      from: requesterId,
      io: req.io,
    });

    // Populate requester for socket payload
    const populated = await Friend.findById (friendRequest._id).populate (
      'requester',
      'displayName email avater'
    );

    // Emit to recipient if they are online
    if (req.io) {
      req.io.to (recipientId).emit ('friend-request', {
        request: populated,
      });
    }

    await logAction (req.user.id, 'SEND_FRIEND_REQUEST', req, { recipientId }, true);

    return res.status (201).json ({
      success: true,
      message: 'Friend request send.',
      request: populated,
    });
  } catch (error) {
    console.error ('Send Friend Request Error:', error);
    await logAction (req.user.id, 'SEND_FRIEND_REQUEST', req, { recipientId }, false);  
    return res
      .status (500)
      .json ({success: false, message: 'Internal Server Error.'});
  }
};

exports.acceptFriendRequest = async (req, res) => {
  try {
    const {requestId} = req.body;
    const userId = req.user.id;

    if (!requestId) {
      return res
        .status (400)
        .json ({success: false, message: 'Request ID is required.'});
    }

    const friendRequest = await Friend.findById (requestId)
      .populate ('requester', 'displayName email avatar')
      .populate ('recipient', 'displayName email avatar');

    if (!friendRequest) {
      return res.status (400).json ({
        success: false,
        message: 'Friend request not found.',
      });
    }

    if (friendRequest.recipient._id.toString () !== userId) {
      return res.status (403).json ({
        success: false,
        message: 'Unauthorized to accept thsi request.',
      });
    }

    if (friendRequest.status !== 'pending') {
      return res.status (400).json ({
        success: false,
        message: 'This request is not pending.',
      });
    }

    // Accept: update status
    friendRequest.status = 'accepted';
    await friendRequest.save ();

    // Trigger Notification
    await notificationService.createNotification ({
      recipient: friendRequest.requester._id,
      type: 'friend_accepted',
      referenceId: friendRequest._id,
      from: userId,
      io: req.io,
    });

    // Emit to requester
    if (req.io) {
      req.io
        .to (friendRequest.requester._id.toString ())
        .emit ('friend-accepted', {
          friendship: friendRequest,
        });
    }

      await logAction (req.user.id, 'ACCEPT_FRIEND_REQUEST', req, { requestId }, true); 

    return res.status (200).json ({
      success: true,
      message: 'Friend request accepted.',
      friend: friendRequest,
    });
  } catch (error) {
    console.error ('Accept Friend Request Error:', error);
    await logAction (req.user.id, 'ACCEPT_FRIEND_REQUEST', req, { requestId }, false);
    return res
      .status (500)
      .json ({success: false, message: 'Internal Server Error.'});
  }
};

// Post /friends/reject
exports.rejectFriendRequest = async (req, res) => {
  try {
    const {requestId} = req.body;
    const userId = req.user.id;

    if (!requestId) {
      return res.status (400).json ({
        success: false,
        message: 'Request ID is required.',
      });
    }

    const friendRequest = await Friend.findById (requestId);
    if (!friendRequest) {
      return res.status (404).json ({
        success: false,
        message: 'Friend request not found.',
      });
    }

    if (friendRequest.recipient.toString () !== userId) {
      return res.status (403).json ({
        success: false,
        message: 'Unauthorized.',
      });
    }

    if (friendRequest.status !== 'pending') {
      return res.status (400).json ({
        success: false,
        message: 'This request is not pending.',
      });
    }

    friendRequest.status = 'rejected';
    await friendRequest.save ();

    return res.status (200).json ({
      success: true,
      message: 'Friend request rejected.',
    });
  } catch (error) {
    console.error ('Rejected Friend Request Error:', error);
    return res.status (500).json ({
      success: false,
      message: 'Internal Server Error.',
    });
  }
};

// DELETE /friends/remove
exports.removeFriend = async (req, res) => {
  try {
    const {friendId} = req.body; // friendId is the user ID of the friend to remove
    const userId = req.user.id;

    if (!friendId) {
      return res
        .status (400)
        .json ({success: false, message: 'Friend ID is required.'});
    }

    // Find the accepted friendship between the two users
    const friendship = await Friend.findOne ({
      $or: [
        {requester: userId, recipient: friendId},
        {requester: friendId, recipient: userId},
      ],
      status: 'accepted',
    });

    if (!friendship) {
      return res
        .status (404)
        .json ({success: false, message: 'Friend not found.'});
    }

    // Option 1: Delete the record
    await friendship.deleteOne ();
    // Option 2: Set status to 'rejected' if you want to keep history
    // friendship.status = 'rejected';
    // await friendship.save();

    await logAction (req.user.id, 'REMOVE_FRIEND', req, { friendId }, true);

    return res.status (200).json ({
      success: true,
      message: 'Friend removed successfully.',
    });
  } catch (error) {
    console.error ('Remove Friend Error:', error);
    await logAction (req.user.id, 'REMOVE_FRIEND', req, { friendId }, false);
    return res
      .status (500)
      .json ({success: false, message: 'Internal Server Error.'});
  }
};

// GET /friends
exports.getFriends = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find all accepted friendships where user is either requester or recipient
    const friendships = await Friend.find ({
      $or: [{requester: userId}, {recipient: userId}],
      status: 'accepted',
    })
      .populate ('requester', 'displayName email avatar')
      .populate ('recipient', 'displayName email avatar')
      .lean ();

    // Extract the friend user objects
    const friends = friendships.map (f => {
      if (f.requester._id.toString () === userId) {
        return f.recipient;
      } else {
        return f.requester;
      }
    });

    return res.status (200).json ({
      success: true,
      count: friends.length,
      friends,
    });
  } catch (error) {
    console.error ('Get Friends Error:', error);
    return res
      .status (500)
      .json ({success: false, message: 'Internal Server Error.'});
  }
};

// GET /friends/requests
exports.getFriendRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find all pending requests where user is the recipient
    const requests = await Friend.find ({
      recipient: userId,
      status: 'pending',
    })
      .populate ('requester', 'displayName email avatar')
      .lean ();

    return res.status (200).json ({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error ('Get Friend Requests Error:', error);
    return res
      .status (500)
      .json ({success: false, message: 'Internal Server Error.'});
  }
};

// Cancel a pending request (requester withdraws)
exports.cancelRequest = async (req, res) => {
  try {
    const {requestId} = req.body;
    const userId = req.user.id;

    if (!requestId)
      return res.status (400).json ({
        success: false,
        message: 'Request ID required.',
      });

    const friendRequest = await Friend.findById (requestId);
    if (!friendRequest)
      return res.status (404).json ({
        success: false,
        message: 'Request not found.',
      });

    // Only the requester can cancel
    if (friendRequest.requester.toString () !== userId) {
      return res.status (403).json ({
        success: false,
        message: 'Unauthorized.',
      });
    }

    if (friendRequest.status !== 'pending') {
      return res.status (400).json ({
        success: false,
        message: 'Only pending requests can be cancelled.',
      });
    }

    // Delete the document (or set status to 'cancelled' if you want history)
    await friendRequest.deleteOne ();

    return res.status (200).json ({
      success: true,
      message: 'Friend request cancelled.',
    });
  } catch (error) {
    console.error ('Cancel Friend Request Error: ', error);
    return res.status (500).json ({
      success: false,
      message: 'Internal Server Error.',
    });
  }
};

// Block a user (and remove any existing friendship)
exports.blockUser = async (req, res) => {
  try {
    const {userId: blockUserId} = req.body;
    const currentUserId = req.user.id;

    if (!blockUserId)
      return res
        .status (400)
        .json ({success: false, message: 'User ID to block is required.'});
    if (currentUserId === blockUserId)
      return res
        .status (400)
        .json ({success: false, message: 'Cannot block yourself.'});

    // Check if user exists
    const userToBlock = await User.findById (blockUserId);
    if (!userToBlock)
      return res
        .status (404)
        .json ({success: false, message: 'User not found.'});

    // Find any existing relationship
    let relationship = await getExistingRelationship (currentUserId, blockUserId);

    if (relationship) {
      // If already blocked, respond accordingly
      if (relationship.status === 'blocked') {
        return res
          .status (400)
          .json ({success: false, message: 'User already blocked.'});
      }
      // Update to blocked
      relationship.status = 'blocked';
      await relationship.save ();
    } else {
      // Create new blocked relationship
      relationship = await Friend.create ({
        requester: currentUserId,
        recipient: blockUserId,
        status: 'blocked',
      });
    }

    await logAction (req.user.id, 'BLOCK_USER', req, { blockUserId }, true);
    return res.status (200).json ({
      success: true,
      message: 'User blocked.',
    });
  } catch (error) {
    console.error ('Block User Error:', error);
    await logAction (req.user.id, 'BLOCK_USER', req, { blockUserId }, false);
    return res
      .status (500)
      .json ({success: false, message: 'Internal Server Error.'});
  }
};

// GET /friends/blocked
exports.getBlockedUsers = async (req, res) => {
  try {
    const userId = req.user.id;
    const blocked = await Friend.find({ requester: userId, status: 'blocked' })
      .populate('recipient', 'displayName email avatar status')
      .lean();
    const blockedUsers = blocked.map(b => b.recipient);
    return res.status(200).json({ success: true, count: blockedUsers.length, blockedUsers });
  } catch (error) {
    console.error('Get Blocked Users Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// POST /friends/unblock
exports.unblockUser = async (req, res) => {
  try {
    const { userId: unblockUserId } = req.body;
    const currentUserId = req.user.id;
    if (!unblockUserId)
      return res.status(400).json({ success: false, message: 'User ID required.' });
    const relationship = await getExistingRelationship(currentUserId, unblockUserId);
    if (!relationship || relationship.status !== 'blocked')
      return res.status(404).json({ success: false, message: 'User is not blocked.' });
    await relationship.deleteOne();
    await logAction(req.user.id, 'UNBLOCK_USER', req, { unblockUserId }, true);
    return res.status(200).json({ success: true, message: 'User unblocked.' });
  } catch (error) {
    console.error('Unblock User Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// GET /friends/recommendations — friends-of-friends algorithm
exports.getRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    // My accepted friends
    const myFriendships = await Friend.find({
      $or: [{ requester: userId }, { recipient: userId }],
      status: 'accepted',
    }).lean();
    const myFriendIds = myFriendships.map(f =>
      f.requester.toString() === userId ? f.recipient.toString() : f.requester.toString()
    );

    // All people I have any relationship with (exclude from suggestions)
    const myAllRelationships = await Friend.find({
      $or: [{ requester: userId }, { recipient: userId }],
    }).lean();
    const excludedIds = new Set(
      myAllRelationships.map(f =>
        f.requester.toString() === userId ? f.recipient.toString() : f.requester.toString()
      )
    );
    excludedIds.add(userId);

    // Tally mutual friend counts
    const mutualCounts = {};
    if (myFriendIds.length > 0) {
      const fof = await Friend.find({
        $or: [{ requester: { $in: myFriendIds } }, { recipient: { $in: myFriendIds } }],
        status: 'accepted',
      }).lean();
      for (const f of fof) {
        const a = f.requester.toString();
        const b = f.recipient.toString();
        if (myFriendIds.includes(a) && !excludedIds.has(b)) mutualCounts[b] = (mutualCounts[b] || 0) + 1;
        if (myFriendIds.includes(b) && !excludedIds.has(a)) mutualCounts[a] = (mutualCounts[a] || 0) + 1;
      }
    }

    const recommendedIds = Object.entries(mutualCounts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id]) => id);
    const randomPad = 10 - recommendedIds.length;
    const randomUsers = randomPad > 0
      ? await User.find({ _id: { $nin: [...excludedIds, ...recommendedIds] } })
          .select('displayName email avatar status bio').limit(randomPad).lean()
      : [];

    const mainRecs = await User.find({ _id: { $in: recommendedIds } })
      .select('displayName email avatar status bio').lean();

    return res.status(200).json({
      success: true,
      recommendations: [
        ...mainRecs.map(u => ({ ...u, mutualFriends: mutualCounts[u._id.toString()] || 0 })),
        ...randomUsers.map(u => ({ ...u, mutualFriends: 0 })),
      ],
    });
  } catch (error) {
    console.error('Get Recommendations Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};
