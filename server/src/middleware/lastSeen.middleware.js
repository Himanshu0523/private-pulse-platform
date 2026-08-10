const User = require("../models/User");

const updateLastSeen = async (req , res , next) => {
    if (req.user && req.user._id) {
        // Update lastSeen asynchronously , don't wait for response
        User.findByIdAndUpdate(req.user._id , {
            lastSeen: new Date()
        }).catch(err => console.error('Failed to update lastSeen:' , err))
    }
    console.log("LAST SEEN middleware");
    next();
};

module.exports = updateLastSeen;