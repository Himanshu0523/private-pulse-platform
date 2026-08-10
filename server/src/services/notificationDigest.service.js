const User = require('../models/User');
const Notification = require('../models/Notification');
// const nodemailer = require('nodemailer'); // Uncomment when email is configured

// Helper: check if current time is within a user's DND window
function isInDND(user) {
  const dnd = user.settings?.notifications?.dnd;
  if (!dnd?.enabled) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [startH, startM] = dnd.start.split(':').map(Number);
  const [endH, endM] = dnd.end.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  if (startMinutes <= endMinutes) {
    // e.g., 22:00 - 06:00 → current between start and end
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  } else {
    // overnight, e.g., 21:00 - 07:00 → current after start OR before end
    return currentMinutes >= startMinutes || currentMinutes < endMinutes;
  }
}

/**
 * Build and send a daily digest email (if email transport is configured).
 * For now, we can simply mark notifications as “digested” or log them.
 */
async function sendDigest(user) {
  // Fetch unread notifications since last digest (or last 24h)
  const lastDigest = user.settings?.notifications?.digest?.lastSent
    ? new Date(user.settings.notifications.digest.lastSent)
    : new Date(Date.now() - 24 * 60 * 60 * 1000);

  const notifications = await Notification.find({
    recipient: user._id,
    read: false,
    createdAt: { $gte: lastDigest },
  }).sort({ createdAt: -1 }).lean();

  if (notifications.length === 0) return;

  // Compile a summary
  let html = `<h2>Your Pulse Digest</h2><ul>`;
  notifications.forEach(n => {
    html += `<li>${n.type}: ${n.payload?.snippet || 'New notification'}</li>`;
  });
  html += `</ul>`;

  // TODO: Integrate your email transporter (e.g., Nodemailer)
  // const transporter = nodemailer.createTransport({ ... });
  // await transporter.sendMail({ ... });

  console.log(`Digest for ${user.email}: ${notifications.length} items`);
  // Optionally, mark them as “digested” (set a flag) or don't clear them.

  // Update last sent timestamp
  await User.findByIdAndUpdate(user._id, {
    $set: { 'settings.notifications.digest.lastSent': new Date() },
  });
}

/**
 * Run the digest scheduler (call every minute or via cron).
 */
async function runDigestScheduler() {
  const now = new Date();
  const users = await User.find({
    'settings.notifications.digest.enabled': true,
  }).lean();

  for (const user of users) {
    // Skip if currently in DND (digests are sent outside DND window)
    if (isInDND(user)) continue;

    const time = user.settings.notifications.digest.time;
    if (!time) continue;
    const [h, m] = time.split(':').map(Number);
    if (now.getHours() === h && now.getMinutes() === m) {
      // It's digest o'clock!
      await sendDigest(user);
    }
  }
}

module.exports = { isInDND, runDigestScheduler, sendDigest };