const mongoose = require('mongoose');
const conversationSchema = new mongoose.Schema(
    {
        participants: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                required: true,
            },
        ],
        lastMessage: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message',
            default: null,
        },
        groupName: { 
            type: String, 
            trim: true, 
            maxlength: 100 
        },
        groupAvatar: { 
            type: String, 
            default: null 
        },
        createdBy: { 
            type: mongoose.Schema.Types.ObjectId, 
            ref: 'User' 
        },
        admins: [
            { 
                type: mongoose.Schema.Types.ObjectId, 
                ref: 'User' 
            },
        ],
        lastMessageAt: {
            type: Date,
            default: Date.now,
        },
        isGroup: {
            type: Boolean,
            default: false,
        },
    },
    { 
        timestamps: true 
    }
);


// Index for faster queries
conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });


module.exports = mongoose.model('Conversation' , conversationSchema);