const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },

    displayName: {
      type: String,
      required: [true, "Display name is required"],
      trim: true,
      maxlength: 50,
    },

    avatar: {
      type: String,
      default: null,
    },

    bio: {
      type: String,
      default: "",
      maxlength: 200,
    },

    status: {
      type: String,
      enum: ["online", "offline", "away", "busy"],
      default: "offline",
    },

    customStatus: {
      type: String,
      default: "",
      maxlength: 100,
    },

    lastSeen: {
      type: Date,
      default: Date.now,
    },

    refreshTokens: [
      {
        token: { type: String, required: true }, // hashed
        expiresAt: { type: Date, required: true },
        createdAt: { type: Date, default: Date.now },
      }
    ],

    loginAttempts: {
      type: Number,
      default: 0,
    },

    lockUntil: {
      type: Date,
      default: null,
    },

    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },

    twoFactorSecret: {
      type: String,
      default: null,
      select: false,
    },

    twoFactorBackupCodes: {
      type: [String],
      default: [],
      select: false,
    },

    twoFactorTempSecret: {
      type: String,
      default: null,
      select: false,
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    passwordResetToken: {
      type: String,
      default: null,
      select: false,
    },

    passwordResetExpires: {
      type: Date,
      default: null,
      select: false,
    },

    dataRegion: {
      type: String,
      enum: ['us', 'eu', 'apac'],
      default: 'us',
    },

    passwordHashAlgo: {
      type: String,
      enum: ['bcrypt', 'argon2id'],
      default: 'argon2id',
    },

    knownDevices: [
      {
        fingerprintHash: { type: String, required: true },
        userAgent: String,
        ip: String,
        firstSeen: { type: Date, default: Date.now },
        lastSeen: { type: Date, default: Date.now }
      }
    ],

    passkeyCredentials: [
      {
        credentialID: { type: String, required: true },
        credentialPublicKey: { type: String, required: true },
        counter: { type: Number, default: 0 },
        transports: [String],
        createdAt: { type: Date, default: Date.now }
      }
    ],

    migrationRequest: {
      targetRegion: { type: String, enum: ['us', 'eu', 'apac'] },
      requestedAt: { type: Date },
      scheduledAt: { type: Date },
      completedAt: { type: Date },
      status: { type: String, enum: ['pending', 'completed', 'cancelled'], default: 'pending' },
    },

    emailVerificationToken: {
      type: String,
      default: null,
      select: false,
    },

    emailVerificationExpires: {
      type: Date,
      default: null,
      select: false,
    },

    passwordResetToken: {
      type: String,
      default: null,
      select: false,
    },

    passwordResetExpires: {
      type: Date,
      default: null,
      select: false,
    },

    devices: [
      {
        deviceId: { type: String, required: true },
        publicKey: {
          kty: String,
          crv: String,
          x: String,
          y: String,
        },
        keyVersion: { type: Number, default: 1 },
        pushSubscription: {
          endpoint: String,
          keys: {
            p256dh: String,
            auth: String,
          },
        },
      },
    ],

    settings: {
      notifications: {
        email: {
          type: Boolean,
          default: true,
        },
        push: {
          type: Boolean,
          default: true,  
        },
        privacy: {
          profileVisibility: {
            type: String,
            enum: ["public", "friends", "private"],
            default: "public",
          },
        },
        theme: {
          type: String,
          default: "light",
        },
      },
    },
    dnd: {
  enabled: { type: Boolean, default: false },
  start: { type: String, default: '21:00' }, // 24h format
  end: { type: String, default: '07:00' },
},
digest: {
  enabled: { type: Boolean, default: false },
  time: { type: String, default: '08:00' }, // when to send daily summary
},
keywords: [{ type: String, trim: true, lowercase: true }], // alert triggers
mutedConversations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' }],
mutedRooms: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Room' }],
  },
  { timestamps: true },
);

const passwordService = require('../services/password.service');

// Hash password before saving using Argon2id / Password Service
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const result = await passwordService.hashPassword(this.password);
  this.password = result.hash;
  this.passwordHashAlgo = result.algo;
});

// Compare entered password with hashed password (supports Argon2id & bcrypt)
userSchema.methods.comparePassword = async function (userPassword) {
  const isMatch = await passwordService.verifyPassword(userPassword, this.password, this.passwordHashAlgo || 'bcrypt');
  if (isMatch && this.password?.startsWith('$2')) {
    try {
      const upgraded = await passwordService.hashPassword(userPassword);
      await this.constructor.updateOne(
        { _id: this._id },
        { password: upgraded.hash, passwordHashAlgo: upgraded.algo }
      );
    } catch (migErr) {
      console.warn('[User] Transparent password migration notice:', migErr.message);
    }
  }
  return isMatch;
};

// Check if account is currently locked
userSchema.methods.isLocked = function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

module.exports = mongoose.model("User", userSchema);
