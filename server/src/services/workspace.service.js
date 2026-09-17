const Workspace = require('../models/Workspace');
const WorkspaceMember = require('../models/WorkspaceMember');
const User = require('../models/User');

/**
 * Generate a unique slug from workspace name.
 */
async function generateUniqueSlug(name) {
  const baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  let slug = baseSlug;
  let counter = 1;
  while (await Workspace.findOne({ slug })) {
    slug = `${baseSlug}-${counter++}`;
  }
  return slug;
}

/**
 * Create a new workspace and add the creator as admin.
 */
exports.createWorkspace = async (userId, { name, logo }) => {
  const slug = await generateUniqueSlug(name);
  const workspace = await Workspace.create({
    name,
    slug,
    owner: userId,
    logo: logo || null,
  });
  // Add creator as admin member
  await WorkspaceMember.create({
    workspace: workspace._id,
    user: userId,
    role: 'admin',
  });
  return workspace;
};

/**
 * Get all workspaces the user is a member of.
 */
exports.getUserWorkspaces = async (userId) => {
  const memberships = await WorkspaceMember.find({ user: userId }).populate('workspace');
  return memberships.map(m => m.workspace);
};

/**
 * Get a single workspace by its slug.
 */
exports.getWorkspaceBySlug = async (slug) => {
  return Workspace.findOne({ slug });
};

/**
 * Update workspace settings (only owner or admin).
 */
exports.updateWorkspace = async (workspaceId, updates) => {
  const workspace = await Workspace.findByIdAndUpdate(workspaceId, { $set: updates }, { returnDocument: 'after' });
  return workspace;
};

/**
 * Delete a workspace (only owner).
 */
exports.deleteWorkspace = async (workspaceId) => {
  await Workspace.deleteOne({ _id: workspaceId });
  await WorkspaceMember.deleteMany({ workspace: workspaceId });
  // Optionally delete all related data (conversations, messages, files) here or via cascade
};