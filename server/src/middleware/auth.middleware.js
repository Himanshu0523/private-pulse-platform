const jwtUtils = require("../utils/jwt");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({
                message: "No token provided",
            });
        }

        const decoded = jwtUtils.verifyAccessToken(token);

        const user = await User.findById(decoded.id).select("-password").lean();

        if (!user) {
            return res.status(401).json({
                message: "User not found",
            });
        }

        req.user = user;

        console.log("AUTH middleware");
        next();
    } catch (err) {
        return res.status(401).json({
            message: "Invalid or expired token",
        });
    }
};

module.exports = authMiddleware;