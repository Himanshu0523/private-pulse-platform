const User = require('../models/User');

async function storeUserPublicKey(userId, publicKeyJwk) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const deviceId = 'web';
  const existingDevice = user.devices.find(d => d.deviceId === deviceId);
  if (existingDevice) {
    existingDevice.publicKey = publicKeyJwk;
    // keyVersion is not in schema — just update the key
  } else {
    user.devices.push({ deviceId, publicKey: publicKeyJwk });
  }
  await user.save();
}

async function getPublicKey(userId, deviceId = 'web') {
  const user = await User.findById(userId).select('devices');
  if (!user) return null;
  const device = user.devices.find(d => d.deviceId === deviceId);
  return device ? device.publicKey : null;
}

module.exports = { storeUserPublicKey, getPublicKey };