// Web Audio API Ringtone & Ringback Tone Generator

let audioCtx = null

function getAudioContext() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (AudioContext) {
      audioCtx = new AudioContext()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

let ringtoneInterval = null
let ringbackInterval = null

/**
 * Play an incoming call ringtone (dual-tone melody loop)
 */
export function startRingtone() {
  stopRingtone()
  const ctx = getAudioContext()
  if (!ctx) return

  const playTone = () => {
    try {
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()

      osc1.type = 'sine'
      osc2.type = 'sine'
      osc1.frequency.setValueAtTime(440, ctx.currentTime) // A4
      osc2.frequency.setValueAtTime(480, ctx.currentTime) // B4

      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2)

      osc1.connect(gain)
      osc2.connect(gain)
      gain.connect(ctx.destination)

      osc1.start()
      osc2.start()
      osc1.stop(ctx.currentTime + 1.2)
      osc2.stop(ctx.currentTime + 1.2)
    } catch (e) {
      console.warn('Ringtone error:', e)
    }
  }

  playTone()
  ringtoneInterval = setInterval(playTone, 2000)
}

export function stopRingtone() {
  if (ringtoneInterval) {
    clearInterval(ringtoneInterval)
    ringtoneInterval = null
  }
}

/**
 * Play an outgoing call ringback tone (classic telephone ringback)
 */
export function startRingback() {
  stopRingback()
  const ctx = getAudioContext()
  if (!ctx) return

  const playTone = () => {
    try {
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()

      osc1.type = 'sine'
      osc2.type = 'sine'
      osc1.frequency.setValueAtTime(440, ctx.currentTime)
      osc2.frequency.setValueAtTime(480, ctx.currentTime)

      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5)

      osc1.connect(gain)
      osc2.connect(gain)
      gain.connect(ctx.destination)

      osc1.start()
      osc2.start()
      osc1.stop(ctx.currentTime + 1.5)
      osc2.stop(ctx.currentTime + 1.5)
    } catch (e) {
      console.warn('Ringback error:', e)
    }
  }

  playTone()
  ringbackInterval = setInterval(playTone, 3500)
}

export function stopRingback() {
  if (ringbackInterval) {
    clearInterval(ringbackInterval)
    ringbackInterval = null
  }
}
