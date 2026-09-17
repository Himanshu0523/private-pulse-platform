const jwt = require("jsonwebtoken");

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || "pulse-jwt-secret-key";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || "pulse-jwt-refresh-secret-key";

const JWT_ACCESS_EXPIRE = "15m";
const JWT_REFRESH_EXPIRE = "7d";

const JWT_ISSUER = "pulse-platform";
const JWT_AUDIENCE = "pulse-api";
const JWT_ALGORITHM = "HS256";

// Create Access Token
const createAccessToken = (userId) => {
    return jwt.sign(
        { id: userId.toString() },
        JWT_ACCESS_SECRET,
        {
            expiresIn: JWT_ACCESS_EXPIRE,
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
            algorithm: JWT_ALGORITHM,
        }
    );
};

// Create Refresh Token
const createRefreshToken = (userId) => {
    return jwt.sign(
        { id: userId.toString() },
        JWT_REFRESH_SECRET,
        {
            expiresIn: JWT_REFRESH_EXPIRE,
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
            algorithm: JWT_ALGORITHM,
        }
    );
};

// Verify Access Token
const verifyAccessToken = (token) => {
    if (!token || typeof token !== "string") {
        throw new Error("Invalid token format");
    }
    const decoded = jwt.verify(token, JWT_ACCESS_SECRET, {
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
    });
    if (!decoded || !decoded.id) {
        throw new Error("Token is missing required subject claim");
    }
    return decoded;
};

// Verify Refresh Token
const verifyRefreshToken = (token) => {
    if (!token || typeof token !== "string") {
        throw new Error("Invalid token format");
    }
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET, {
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
    });
    if (!decoded || !decoded.id) {
        throw new Error("Token is missing required subject claim");
    }
    return decoded;
};

module.exports = {
    JWT_ISSUER,
    JWT_AUDIENCE,
    JWT_ALGORITHM,
    createAccessToken,
    createRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
};