const os = require('os');

module.exports = {
  // mediasoup worker settings
  numWorkers: parseInt(process.env.MEDIASOUP_NUM_WORKERS, 10) || 1,
  worker: {
    rtcMinPort: parseInt(process.env.MEDIASOUP_MIN_PORT, 10) || 40000,
    rtcMaxPort: parseInt(process.env.MEDIASOUP_MAX_PORT, 10) || 49999,
    logLevel: process.env.MEDIASOUP_LOG_LEVEL || 'warn',
    logTags: [
      'info',
      'ice',
      'dtls',
      'rtp',
      'srtp',
      'rtcp',
    ],
  },
  router: {
    mediaCodecs: [
      {
        kind: 'audio',
        mimeType: 'audio/opus',
        clockRate: 48000,
        channels: 2,
      },
      {
        kind: 'video',
        mimeType: 'video/VP8',
        clockRate: 90000,
        parameters: {
          'x-google-start-bitrate': 1000,
        },
      },
      {
        kind: 'video',
        mimeType: 'video/VP9',
        clockRate: 90000,
        parameters: {
          'profile-id': 2,
          'x-google-start-bitrate': 1000,
        },
      },
      {
        kind: 'video',
        mimeType: 'video/H264',
        clockRate: 90000,
        parameters: {
          'packetization-mode': 1,
          'profile-level-id': '4d0032',
          'level-asymmetry-allowed': 1,
          'x-google-start-bitrate': 1000,
        },
      },
    ],
  },
  // WebRTC transport settings
  webRtcTransport: {
    listenIps: [
      {
        ip: process.env.MEDIASOUP_LISTEN_IP || '0.0.0.0',
        announcedIp: process.env.ANNOUNCED_IP || '127.0.0.1',
      },
    ],
    enableUdp: true,
    enableTcp: true,
    preferUdp: true,
    initialAvailableOutgoingBitrate: 1000000,
    minimumAvailableOutgoingBitrate: 600000,
    maxSctpMessageSize: 262144,
  },
  // Simulcast video encodings configuration defaults
  simulcastEncodings: [
    { rid: 'r0', maxBitrate: 150000, scaleResolutionDownBy: 4.0, maxFramerate: 15 },
    { rid: 'r1', maxBitrate: 500000, scaleResolutionDownBy: 2.0, maxFramerate: 24 },
    { rid: 'r2', maxBitrate: 1500000, scaleResolutionDownBy: 1.0, maxFramerate: 30 },
  ],
};