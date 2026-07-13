exports.getWebRTCConfig = (req , res) => {
    const config = {
        iceServers: [
            {
                urls: process.env.STUN_SERVER || 'stun:stun.l.google.com:19302'
            },

            
        ]
    }
}