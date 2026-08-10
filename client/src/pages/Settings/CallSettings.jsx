import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/context/ToastContext'
import {
  Mic,
  Camera,
  Volume2,
  Video,
  VideoOff,
  MicOff,
  Sliders,
  Sparkles,
  Check,
  RefreshCw,
  ArrowLeft
} from 'lucide-react'

export default function CallSettingsPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [audioInputs, setAudioInputs] = useState([])
  const [videoInputs, setVideoInputs] = useState([])
  const [audioOutputs, setAudioOutputs] = useState([])

  const [selectedMic, setSelectedMic] = useState('')
  const [selectedCam, setSelectedCam] = useState('')
  const [selectedSpeaker, setSelectedSpeaker] = useState('')

  const [previewActive, setPreviewActive] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [noiseCancellation, setNoiseCancellation] = useState(true)
  const [hdVideo, setHdVideo] = useState(true)
  const [autoGain, setAutoGain] = useState(true)

  const videoRef = useRef(null)
  const mediaStreamRef = useRef(null)

  const stopPreview = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop())
      mediaStreamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setPreviewActive(false)
  }, [])

  const getDevices = useCallback(async () => {
    try {
      // Request permission first to get device labels
      await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      const devices = await navigator.mediaDevices.enumerateDevices()

      const mics = devices.filter((d) => d.kind === 'audioinput')
      const cams = devices.filter((d) => d.kind === 'videoinput')
      const speakers = devices.filter((d) => d.kind === 'audiooutput')

      setAudioInputs(mics)
      setVideoInputs(cams)
      setAudioOutputs(speakers)

      if (mics.length) setSelectedMic((prev) => prev || mics[0].deviceId)
      if (cams.length) setSelectedCam((prev) => prev || cams[0].deviceId)
      if (speakers.length) setSelectedSpeaker((prev) => prev || speakers[0].deviceId)
    } catch (err) {
      console.warn('Could not enumerate media devices:', err)
      showToast('Camera or Microphone access denied. Check browser permissions.', 'error')
    }
  }, [showToast])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) {
        getDevices()
      }
    })
    return () => {
      active = false
      stopPreview()
    }
  }, [getDevices, stopPreview])

  const startPreview = async () => {
    try {
      stopPreview()
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedMic ? { deviceId: { exact: selectedMic } } : true,
        video: selectedCam
          ? {
              deviceId: { exact: selectedCam },
              width: hdVideo ? 1280 : 640,
              height: hdVideo ? 720 : 480
            }
          : true
      })

      mediaStreamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setPreviewActive(true)
      setIsMuted(false)
      setIsVideoOff(false)
    } catch (err) {
      console.error('Failed to start camera preview:', err)
      showToast('Failed to start media preview', 'error')
    }
  }

  const toggleMicPreview = () => {
    if (!mediaStreamRef.current) return
    const audioTrack = mediaStreamRef.current.getAudioTracks()[0]
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled
      setIsMuted(!audioTrack.enabled)
    }
  }

  const toggleVideoPreview = () => {
    if (!mediaStreamRef.current) return
    const videoTrack = mediaStreamRef.current.getVideoTracks()[0]
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled
      setIsVideoOff(!videoTrack.enabled)
    }
  }

  const saveSettings = () => {
    localStorage.setItem(
      'call_settings',
      JSON.stringify({
        selectedMic,
        selectedCam,
        selectedSpeaker,
        noiseCancellation,
        hdVideo,
        autoGain
      })
    )
    showToast('Call settings saved successfully', 'success')
    setTimeout(() => {
      navigate(-1)
    }, 500)
  }

  return (
    <div className="py-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Go Back"
          >
            <ArrowLeft className="h-5 w-5 text-text" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-text">Call & Audio/Video Settings</h1>
            <p className="text-sm text-muted">Configure your devices, video quality, and audio preferences.</p>
          </div>
        </div>
        <Button onClick={saveSettings} className="gap-2">
          <Check className="h-4 w-4" />
          Save Settings
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Device Selection Card */}
        <Card className="p-6 space-y-5 border-border bg-surface">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <h2 className="text-lg font-semibold text-text flex items-center gap-2">
              <Sliders className="h-5 w-5 text-primary" />
              Device Selection
            </h2>
            <button
              onClick={getDevices}
              className="text-xs text-muted hover:text-text flex items-center gap-1 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          {/* Microphone */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted flex items-center gap-1.5">
              <Mic className="h-4 w-4 text-primary" /> Microphone
            </label>
            <select
              value={selectedMic}
              onChange={(e) => setSelectedMic(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {audioInputs.length === 0 && <option value="">Default Microphone</option>}
              {audioInputs.map((device, i) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Microphone ${i + 1}`}
                </option>
              ))}
            </select>
          </div>

          {/* Camera */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted flex items-center gap-1.5">
              <Camera className="h-4 w-4 text-primary" /> Camera
            </label>
            <select
              value={selectedCam}
              onChange={(e) => setSelectedCam(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {videoInputs.length === 0 && <option value="">Default Camera</option>}
              {videoInputs.map((device, i) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Camera ${i + 1}`}
                </option>
              ))}
            </select>
          </div>

          {/* Speakers */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted flex items-center gap-1.5">
              <Volume2 className="h-4 w-4 text-primary" /> Speaker / Audio Output
            </label>
            <select
              value={selectedSpeaker}
              onChange={(e) => setSelectedSpeaker(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {audioOutputs.length === 0 && <option value="">System Default Speaker</option>}
              {audioOutputs.map((device, i) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Speaker ${i + 1}`}
                </option>
              ))}
            </select>
          </div>

          {/* Audio Toggles */}
          <div className="pt-2 border-t border-border space-y-3">
            <h3 className="text-xs font-semibold text-muted uppercase tracking-wider">Audio Processing</h3>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-text">AI Noise Suppression</span>
              <input
                type="checkbox"
                checked={noiseCancellation}
                onChange={(e) => setNoiseCancellation(e.target.checked)}
                className="h-4 w-4 rounded accent-primary cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-text">Auto Gain Control</span>
              <input
                type="checkbox"
                checked={autoGain}
                onChange={(e) => setAutoGain(e.target.checked)}
                className="h-4 w-4 rounded accent-primary cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-text">HD Video Quality (720p/1080p)</span>
              <input
                type="checkbox"
                checked={hdVideo}
                onChange={(e) => setHdVideo(e.target.checked)}
                className="h-4 w-4 rounded accent-primary cursor-pointer"
              />
            </label>
          </div>
        </Card>

        {/* Live Camera & Mic Test Preview */}
        <Card className="p-6 border-border bg-surface flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-text flex items-center gap-2 mb-3">
              <Sparkles className="h-5 w-5 text-primary" />
              Device Test & Preview
            </h2>
            <div className="relative aspect-video rounded-xl bg-background border border-border overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${previewActive && !isVideoOff ? 'block' : 'hidden'}`}
              />

              {(!previewActive || isVideoOff) && (
                <div className="flex flex-col items-center gap-2 text-muted text-center p-4">
                  <VideoOff className="h-10 w-10 opacity-50" />
                  <p className="text-xs font-medium">
                    {previewActive ? 'Camera Feed Disabled' : 'Click "Start Test" below to check camera and mic'}
                  </p>
                </div>
              )}

              {previewActive && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-background/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-border">
                  <button
                    onClick={toggleMicPreview}
                    className={`p-2 rounded-full transition-colors ${
                      isMuted ? 'bg-red-500/20 text-red-500' : 'bg-surface hover:bg-surface-hover text-text'
                    }`}
                  >
                    {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={toggleVideoPreview}
                    className={`p-2 rounded-full transition-colors ${
                      isVideoOff ? 'bg-red-500/20 text-red-500' : 'bg-surface hover:bg-surface-hover text-text'
                    }`}
                  >
                    {isVideoOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between">
            <span className="text-xs text-muted">
              {previewActive ? 'Stream active' : 'Stream inactive'}
            </span>
            {previewActive ? (
              <Button variant="danger" size="sm" onClick={stopPreview}>
                Stop Test
              </Button>
            ) : (
              <Button size="sm" onClick={startPreview}>
                Start Test
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}