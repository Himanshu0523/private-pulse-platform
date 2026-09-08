const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const userController = require("../controllers/user.controller");
const userDeletionController = require("../controllers/userDeletion.controller");
const dataExportController = require("../controllers/dataExport.controller");
const updateLastSeen = require("../middleware/lastSeen.middleware")
const upload = require('../middleware/upload.middleware')
const { validate, updateProfileSchema, settingsSchema } = require('../validators/user.validator');


router.use(authMiddleware, updateLastSeen);


router.get("/me", userController.getMe);
router.put(
  "/me",
  (req, res, next) => {
    console.log(">>>> /users/me route reached");
    next();
  },
  validate(updateProfileSchema),
  userController.updateMe
);


router.put("/profile", userController.updateProfile);

router.put(
  "/avatar",
  (req, res, next) => {
    console.log(">>>> /users/avatar route reached");
    next();
  },
  upload.single("avatar"),
  userController.updateAvatar
);

router.get("/search", userController.searchUsers);

router.route('/settings')
  .put(validate(settingsSchema), userController.updateSettings)
  .patch(validate(settingsSchema), userController.updateSettings);

router.route('/status')
  .put(userController.updateStatus)
  .patch(userController.updateStatus);

// GDPR: Data export (right to data portability)
router.get('/me/export', dataExportController.exportData);

// GDPR: Account deletion (right to erasure)
router.delete('/me/delete-account', userDeletionController.deleteAccount);

router.get("/:id", userController.getUserById);

module.exports = router;