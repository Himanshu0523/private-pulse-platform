const User = require("../models/User");
const Friend = require("../models/Friend");

const onlineUsers = new Map();

module.exports = async (io, socket) => {

    const userId = socket.userId;

    onlineUsers.set(userId, socket.id);

    await User.findByIdAndUpdate(userId, {
        status: "online",
        lastSeen: new Date(),
    });

    const friends = await Friend.find({
        $or: [
            { requester: userId },
            { recipient: userId },
        ],
        status: "accepted",
    }).lean();

    const friendIds = friends.map((friend) =>
        friend.requester.toString() === userId
            ? friend.recipient.toString()
            : friend.requester.toString()
    );

    // Notify online
    friendIds.forEach((friendId) => {
        const socketId = onlineUsers.get(friendId);

        if (socketId) {
            io.to(socketId).emit("friend-online", {
                userId,
                displayName: socket.user.displayName,
                avatar: socket.user.avatar,
            });
        }
    });

    socket.on("status-update", async (status) => {

        if (!["online", "away", "busy"].includes(status))
            return;

        await User.findByIdAndUpdate(userId, {
            status,
        });

        friendIds.forEach((friendId) => {
            const socketId = onlineUsers.get(friendId);

            if (socketId) {
                io.to(socketId).emit("friend-status", {
                    userId,
                    status,
                });
            }
        });

    });

    socket.on("disconnect", async () => {

        onlineUsers.delete(userId);

        await User.findByIdAndUpdate(userId, {
            status: "offline",
            lastSeen: new Date(),
        });

        friendIds.forEach((friendId) => {
            const socketId = onlineUsers.get(friendId);

            if (socketId) {
                io.to(socketId).emit("friend-offline", {
                    userId,
                });
            }
        });

    });

};