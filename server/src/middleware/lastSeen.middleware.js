const User = require("../models/User");

const updateLastSeen = async (req , res , next) => {
    if (req.user && req.user.id) {
        // Update lastSeen asynchronously , don't wait for response
        User.findByIdAndUpdate(req.user.id , {
            lastSeen: new Date()
        }).catch(err => console.error('Failed to update lastSeen:' , err))
    }
    next();
};

module.exports = updateLastSeen;