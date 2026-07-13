const User = require("../models/User");
const cacheService = require("../services/cache.service");
const logAction = require("../utils/logAction");
// check Self Id
exports.getMe = async (req, res) => {
    try {
        const userId = req.user.id;
        const cacheKey = `user:profile:${userId}`;
        const user = await cacheService.getOrSet(cacheKey , async () => {
            return await User.findById(userId).select("-password");
        } , 300); // cache for 5 minutes
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            user,
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error ",
        });
    }
};



/**
 * PUT /api/users/profile
 * Update current user's displayName (and optionally other non‑sensitive fields)
 */
exports.updateProfile = async (req, res) => {
    try {
        const { displayName } = req.body;

        if (!displayName) {
            return res.status(400).json({
                success: false,
                message: "Display name is required.",
            });
        }

        // Prevent updating email or password via this endpoint
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { displayName: displayName.trim() },
            { new: true, runValidators: true }
        ).select("-password");

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: updatedUser,
        });
    } catch (error) {
        console.error("Update Profile Error:", error);
        await logAction(req.user.id, 'UPDATE_PROFILE', req, { updates: req.body }, false);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};

/**
 * PUT /api/users/avatar
 * Update current user's avatar URL (or handle file upload if multer is added)
 */
exports.updateAvatar = async (req, res) => {
    try {
        // Check if a file was uploaded
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No image file provided.",
            });
        }

        // Construct the avatar URL (adjust base URL as needed)
        const avatarUrl = `/uploads/avatars/${req.file.filename}`;

        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { avatar: avatarUrl },
            { new: true, runValidators: true }
        ).select("-password");

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        await logAction(req.user.id, 'UPDATE_AVATAR', req, { avatarUrl }, true);
        return res.status(200).json({
            success: true,
            message: "Avatar updated successfully.",
            avatar: updatedUser.avatar,  // now correctly uses updatedUser
            user: updatedUser,
        });
    } catch (error) {
        console.error("Update Avatar Error:", error);
        await logAction(req.user.id, 'UPDATE_AVATAR', req, { avatarUrl: req.file ? `/uploads/avatars/${req.file.filename}` : null }, false);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};

/**
 * GET /api/users/search?q=...
 * Search users by displayName or email (case‑insensitive, partial match)
 */
exports.searchUsers = async (req, res) => {
    try {
        const { q , page = 1, limit = 20 } = req.query;
        if (!q || q.trim() === '') {
            return res.status(400).json({
                success: false,
                message: '  Search query is required.'
            });
        }

        const searchTerm = q.trim();
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const filter = {
            $or : [
                {
                    displayName: {
                        $regex : searchTerm ,
                        $options: 'i'
                    }
                },
                {
                    email: {
                        $regex : searchTerm ,
                        $options: 'i'
                    }
                },
            ],
        };

        const [ users , total ] = await Promise.all ([
            User.find(filter)
            .select('-password')
            .skip(skip)
            .limit(parseInt(limit))
            .lean(),
            User.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true ,
            results: users,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error('Search Users Error:' , error);
        return res.status(500).json({
            success: false ,
            message: 'Internal Server Error.'
        });
    }
};

/**
 * GET /api/users/:id
 * Get a single user's public profile by ID
 */
exports.getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findById(id).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        return res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        console.error("Get User By ID Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};


exports.updateMe = async (req , res) => {
    try {
        const { displayName , bio } = req.body;
        const updates = {};
        if (displayName) updates.displayName = displayName.trim();
        if (bio !== undefined) updates.bio = bio.trim();

        const user = await User.findByIdAndUpdate(
            req.user.id,
            updates,
            {
                new : true , runValidators: true
            }
        ).select("-password");
        
        if(!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }
        await logAction(req.user.id, 'UPDATE_PROFILE', req, { updates }, true);

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully.',
            user,
        });
    } catch (error) {
        console.error('Update Me Error: ', error);
        await cacheService.invalidate(`user:profile:${req.user.id}`); // Invalidate cache on error
        await logAction(req.user.id, 'UPDATE_PROFILE', req, { updates: req.body }, false);
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error.'
        });
    }
};


exports.updateSettings = async (req, res) => {
  try {
    const { settings } = req.body;
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ success: false, message: 'Settings object is required.' });
    }

    // Merge with existing settings (deep merge optional)
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Update settings (shallow merge – adjust if nested)
    user.settings = { ...user.settings.toObject(), ...settings };
    await user.save();
    await logAction(req.user.id, 'UPDATE_SETTINGS', req, { settings }, true);

    return res.status(200).json({
      success: true,
      message: 'Settings updated successfully.',
      settings: user.settings,
    });

  } catch (error) {
    console.error('Update Settings Error:', error);
    await logAction(req.user.id, 'UPDATE_SETTINGS', req, { settings: req.body?.settings }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};


exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['online', 'offline', 'away', 'busy'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Valid status is required (online, offline, away, busy).' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { status },
      { new: true }
    ).select('-password');

    return res.status(200).json({
      success: true,
      message: 'Status updated.',
      status: user.status,
    });
  } catch (error) {
    console.error('Update Status Error:', error);
    await logAction(req.user.id, 'UPDATE_STATUS', req, { status: req.body?.status }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};


exports.searchUsers = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    if (!q || q.trim() === '') {
      return res.status(400).json({ success: false, message: 'Search query is required.' });
    }

    const searchTerm = q.trim();
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {
      $or: [
        { displayName: { $regex: searchTerm, $options: 'i' } },
        { email: { $regex: searchTerm, $options: 'i' } },
      ],
    };

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      results: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Search Users Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};