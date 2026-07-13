const mongoose = require('mongoose');
const Conversation = require('./Conversation');

const reactionSchema = new mongoose.Schema(
    {
        emoij: { 
            type: String , 
            required: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    {
        timestamps: true
    }
);


const editHistorySchema = new mongoose.Schema(
    {
        content: {
            type: String,
            required: true,
        },
        editedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        _id: false
    }
);



const messageSchema = new mongoose.Schema(
    {
        Conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Conversation',
            required: true,
        },
        sender : {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        content: {
            type: String,
            required: true,
            maxlength: 5000,// limit
        },
        type: {
            type: String,
            enum: ['text' , 'emoji' , 'image' , 'file' , 'system'],
            default: 'text',
        },
        status: {
            type: String,
            enum: ['sent' , 'delivered' , 'read'],
            default: 'sent',
        },
        deliveredAt: {
            type: Date,
        },
        readAt: {
            type: Date,
        },
        reactions: [ reactionSchema ],
        isDeleted: { type: Boolean , default: false},
        editHistory: [ editHistorySchema ],
        // Optional : reply to message
        replyTo: { type: mongoose.Schema.Types.ObjectId , 
            ref: 'message'
        },
    },
    {
        timestamps: true,
    }
);


messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ sender: 1 , createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);