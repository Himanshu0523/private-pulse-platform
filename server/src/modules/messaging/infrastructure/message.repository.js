/**
 * Messaging Infrastructure Repository
 * Encapsulates MongoDB database access for Message entities.
 */

const Message = require('../../../models/Message');

class MessageRepository {
  async createMessage(data) {
    const message = new Message(data);
    return await message.save();
  }

  async findById(messageId) {
    return await Message.findById(messageId)
      .populate('sender', 'username email avatar')
      .exec();
  }

  async findByConversation(conversationId, options = {}) {
    const { limit = 50, skip = 0, sort = { createdAt: -1 } } = options;
    return await Message.find({ conversation: conversationId, isDeleted: { $ne: true } })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('sender', 'username email avatar')
      .exec();
  }

  async markAsDeleted(messageId, userId) {
    return await Message.findOneAndUpdate(
      { _id: messageId, sender: userId },
      { isDeleted: true, content: 'This message was deleted' },
      { new: true }
    );
  }

  async updateContent(messageId, userId, newContent) {
    return await Message.findOneAndUpdate(
      { _id: messageId, sender: userId, isDeleted: { $ne: true } },
      { content: newContent, isEdited: true, editedAt: new Date() },
      { new: true }
    );
  }
}

module.exports = new MessageRepository();
