const jwt = require("jsonwebtoken");

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || "pulse-jwt-secret-key";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || "pulse-jwt-refresh-secret-key";

const JWT_ACCESS_EXPIRE = "15m";
const JWT_REFRESH_EXPIRE = "7d";

// Create Access Token
const createAccessToken = (userId) => {
    return jwt.sign(
        { id: userId },
        JWT_ACCESS_SECRET,
        {
            expiresIn: JWT_ACCESS_EXPIRE,
        }
    );
};

// Create Refresh Token
const createRefreshToken = (userId) => {
    return jwt.sign(
        { id: userId },
        JWT_REFRESH_SECRET,
        {
            expiresIn: JWT_REFRESH_EXPIRE,
        }
    );
};

// Verify Access Token
const verifyAccessToken = (token) => {
    return jwt.verify(token, JWT_ACCESS_SECRET);
};

// Verify Refresh Token
const verifyRefreshToken = (token) => {
    return jwt.verify(token, JWT_REFRESH_SECRET);
};

module.exports = {
    createAccessToken,
    createRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
};