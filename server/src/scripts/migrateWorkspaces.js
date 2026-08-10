require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Conversation = require('../src/models/Conversation');
const Message = require('../src/models/Message');
const Workspace = require('../src/models/Workspace');
const WorkspaceMember = require('../src/models/WorkspaceMember');

async function migrate() {
  await mongoose.connect(process.env.MONGO_URI);

  const users = await User.find({});
  for (const user of users) {
    // Create personal workspace for each user
    let workspace = await Workspace.findOne({ owner: user._id, name: `${user.displayName}'s Workspace` });
    if (!workspace) {
      workspace = await Workspace.create({
        name: `${user.displayName}'s Workspace`,
        slug: `user-${user._id}`,
        owner: user._id,
      });
      await WorkspaceMember.create({
        workspace: workspace._id,
        user: user._id,
        role: 'admin',
      });
    }
    // Assign all conversations/messages to this workspace
    await Conversation.updateMany(
      { participants: { $elemMatch: { user: user._id } }, workspace: null },
      { $set: { workspace: workspace._id } }
    );
    const convIds = await Conversation.find({ workspace: workspace._id }).distinct('_id');
    await Message.updateMany(
      { conversation: { $in: convIds }, workspace: null },
      { $set: { workspace: workspace._id } }
    );
  }

  console.log('Migration completed.');
  process.exit(0);
}

migrate().catch(err => { console.error(err); process.exit(1); });