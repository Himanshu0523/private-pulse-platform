// server/src/routes/user.routes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const userController = require("../controllers/user.controller");
const updateLastSeen = require("../middleware/lastSeen.middleware")
const upload = require('../middleware/upload.middleware')
const { validate, updateProfileSchema, settingsSchema } = require('../validators/user.validator');


// All routes below require authentication (except GET /:id – optional)
// router.use(authMiddleware); // Apply to all routes in this file
router.use(authMiddleware, updateLastSeen);


// check my Profile
router.get("/me", userController.getMe);
// router.put('/me', validate(updateProfileSchema), userController.updateMe);
router.put(
  "/me",
  (req, res, next) => {
    console.log(">>>> /users/me route reached");
    next();
  },
  validate(updateProfileSchema),
  userController.updateMe
);


// Update profile
router.put("/profile", userController.updateProfile);

// Update avatar
// router.put("/avatar", upload.single('avatar') ,userController.updateAvatar);
router.put(
  "/avatar",
  (req, res, next) => {
    console.log(">>>> /users/avatar route reached");
    next();
  },
  upload.single("avatar"),
  userController.updateAvatar
);

// Search users
router.get("/search", userController.searchUsers);

// Get user by ID (can be public, but we keep authenticated for consistency)
router.get("/:id", userController.getUserById);

// Settings
router.patch('/settings', validate(settingsSchema), userController.updateSettings);

// Status (optional)
router.patch('/status' , userController.updateStatus);

module.exports = router;