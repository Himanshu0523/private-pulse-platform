module.exports = {
  // mediasoup worker settings
  worker: {
    rtcMinPort: 40000,
    rtcMaxPort: 41000,
    logLevel: 'warn',
  },
  // WebRTC transport settings
  webRtcTransport: {
    listenIps: [
      { ip: '0.0.0.0', announcedIp: process.env.ANNOUNCED_IP || '127.0.0.1' },
    ],
    enableUdp: true,
    enableTcp: true,
    preferUdp: true,
    initialAvailableOutgoingBitrate: 1000000,
  },
};