import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createInstantRoom, joinRoom, getOrCreatePersonalRoom } from '@/features/rooms/api/rooms';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/hooks/useAuth';
import {
  Video,
  Zap,
  Home,
  LogIn,
  Copy,
  Check,
  Sparkles,
  Shield,
  Settings,
  Calendar,
  Layers,
  Presentation,
  Clock,
  ArrowRight,
  X,
  Lock,
  VolumeX,
  VideoOff,
  Users,
  Key,
  Share2,
  SlidersHorizontal,
  ExternalLink,
} from 'lucide-react';

export default function RoomsHub() {
  const { user } = useAuth();
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [personalRoom, setPersonalRoom] = useState(null);
  const [copied, setCopied] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [recentRooms, setRecentRooms] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState({
    create: false,
    personal: false,
    join: false,
  });

  // Modal states
  const [showWizard, setShowWizard] = useState(false);
  const [createdRoomInfo, setCreatedRoomInfo] = useState(null);
  const [showPasscodePrompt, setShowPasscodePrompt] = useState(false);
  const [targetJoinCode, setTargetJoinCode] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  // Wizard form settings
  const [wizardSettings, setWizardSettings] = useState({
    title: '',
    muteOnEntry: false,
    videoOffOnEntry: false,
    waitingRoom: false,
    passcode: '',
    allowScreenShare: true,
    allowWhiteboard: true,
    allowChat: true,
  });

  const navigate = useNavigate();
  const { showToast } = useToast();

  // Fetch personal room on mount & retrieve recent rooms from localStorage
  useEffect(() => {
    fetchPersonalRoom();
    const saved = localStorage.getItem('recent_rooms');
    if (saved) {
      try {
        setRecentRooms(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const saveRecentRoom = (code) => {
    const updated = [code, ...recentRooms.filter((c) => c !== code)].slice(0, 5);
    setRecentRooms(updated);
    localStorage.setItem('recent_rooms', JSON.stringify(updated));
  };

  const fetchPersonalRoom = async () => {
    try {
      const { room } = await getOrCreatePersonalRoom();
      setPersonalRoom(room);
    } catch (err) {
      console.error('Failed to load personal room', err);
    }
  };

  // Open Wizard modal
  const handleOpenWizard = () => {
    setWizardSettings({
      title: `${user?.displayName || 'Host'}'s Instant Meeting`,
      muteOnEntry: false,
      videoOffOnEntry: false,
      waitingRoom: false,
      passcode: '',
      allowScreenShare: true,
      allowWhiteboard: true,
      allowChat: true,
    });
    setShowWizard(true);
  };

  // Create room from Wizard
  const handleWizardSubmit = async (e) => {
    e.preventDefault();
    setLoading((s) => ({ ...s, create: true }));
    setError('');

    const payload = {
      title: wizardSettings.title.trim() || 'Instant Meeting',
      settings: {
        muteOnEntry: wizardSettings.muteOnEntry,
        videoOffOnEntry: wizardSettings.videoOffOnEntry,
        waitingRoom: wizardSettings.waitingRoom,
        passcode: wizardSettings.passcode.trim(),
        allowScreenShare: wizardSettings.allowScreenShare,
        allowWhiteboard: wizardSettings.allowWhiteboard,
        allowChat: wizardSettings.allowChat,
      },
    };

    try {
      const { room } = await createInstantRoom(payload);
      saveRecentRoom(room.roomCode);
      setShowWizard(false);
      setCreatedRoomInfo(room);
      showToast('Instant meeting created successfully!', 'success');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create room');
      showToast('Failed to create instant room', 'error');
    } finally {
      setLoading((s) => ({ ...s, create: false }));
    }
  };

  const handlePersonalRoom = async () => {
    setLoading((s) => ({ ...s, personal: true }));
    setError('');
    try {
      const { room } = await getOrCreatePersonalRoom();
      saveRecentRoom(room.roomCode);
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not access personal room');
      showToast('Could not open personal room', 'error');
    } finally {
      setLoading((s) => ({ ...s, personal: false }));
    }
  };

  const handleJoin = async (e) => {
    if (e) e.preventDefault();
    const codeToJoin = (targetJoinCode || roomCodeInput).trim().toUpperCase();
    if (!codeToJoin) return;

    setLoading((s) => ({ ...s, join: true }));
    setError('');
    setPasscodeError('');

    try {
      const { room } = await joinRoom(codeToJoin, passcodeInput.trim());
      saveRecentRoom(room.roomCode);
      setShowPasscodePrompt(false);
      showToast(`Joining room ${room.roomCode}...`, 'info');
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      const isPasscodeErr =
        err.response?.status === 401 ||
        err.response?.data?.passcodeRequired ||
        err.response?.data?.message?.toLowerCase().includes('passcode');

      if (isPasscodeErr) {
        setTargetJoinCode(codeToJoin);
        setShowPasscodePrompt(true);
        if (passcodeInput) {
          setPasscodeError('Incorrect meeting passcode. Please try again.');
        }
      } else {
        setError(err.response?.data?.message || 'Invalid code or room is full');
        showToast('Failed to join room', 'error');
      }
    } finally {
      setLoading((s) => ({ ...s, join: false }));
    }
  };

  const copyPersonalLink = () => {
    if (!personalRoom?.roomCode) return;
    const link = `${window.location.origin}/room/${personalRoom.roomCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    showToast('Personal room link copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const copyCreatedRoomLink = () => {
    if (!createdRoomInfo?.roomCode) return;
    const link = `${window.location.origin}/room/${createdRoomInfo.roomCode}`;
    navigator.clipboard.writeText(link);
    setInviteCopied(true);
    showToast('Room join link copied!', 'success');
    setTimeout(() => setInviteCopied(false), 2000);
  };

  const copyFullInvitation = () => {
    if (!createdRoomInfo?.roomCode) return;
    const link = `${window.location.origin}/room/${createdRoomInfo.roomCode}`;
    let text = `Join my meeting: ${createdRoomInfo.title || 'Instant Meeting'}\nJoin URL: ${link}\nRoom Code: ${createdRoomInfo.roomCode}`;
    if (createdRoomInfo.settings?.passcode) {
      text += `\nPasscode: ${createdRoomInfo.settings.passcode}`;
    }
    navigator.clipboard.writeText(text);
    showToast('Full invitation copied to clipboard!', 'success');
  };

  return (
    <div className="w-full max-w-7xl mx-auto min-h-full flex flex-col p-3 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 overflow-y-auto animate-in fade-in duration-300 text-text">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-5 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-2 sm:space-y-3">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" /> WebRTC & Collaboration Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Rooms Hub</h1>
          <p className="text-white/85 text-xs sm:text-sm">
            Launch instant video conferences, customize meeting security, enter your personal space, or collaborate live with screen sharing and whiteboards.
          </p>
        </div>
        <Video className="absolute -right-8 -bottom-8 h-48 sm:h-64 w-48 sm:w-64 text-white/10 pointer-events-none" />
      </div>

      {/* Quick Action Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* Instant Meeting Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="h-12 w-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
              <Zap className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold">Instant Meeting</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure & create an encrypted live video room with passcode, waiting room, or entry rules.
            </p>
          </div>
          <button
            onClick={handleOpenWizard}
            disabled={loading.create}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            Start Instant Meeting
          </button>
        </div>

        {/* Personal Room Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="h-12 w-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <Home className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold">Personal Room</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your dedicated 24/7 meeting space. Always available at your personal room code.
            </p>
            {personalRoom && (
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-xs font-mono">
                <span className="truncate">Code: {personalRoom.roomCode}</span>
                <button
                  onClick={copyPersonalLink}
                  className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                  title="Copy link"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            )}
          </div>
          <button
            onClick={handlePersonalRoom}
            disabled={loading.personal}
            className="w-full py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            <Home className="h-4 w-4" />
            {loading.personal ? 'Opening Space...' : 'Enter Personal Room'}
          </button>
        </div>

        {/* Join Room Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="h-12 w-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <LogIn className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold">Join Meeting</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter an 8-character meeting code provided by your host to join directly.
            </p>
          </div>
          <form onSubmit={handleJoin} className="space-y-3">
            <input
              type="text"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value)}
              placeholder="e.g. ABC123XY"
              maxLength={10}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono uppercase tracking-widest text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={loading.join || !roomCodeInput.trim()}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {loading.join ? 'Joining...' : 'Join Room'}
            </button>
          </form>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm text-center">
          {error}
        </div>
      )}

      {/* Collaboration Tools Quick Navigation Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Layers className="h-5 w-5 text-indigo-500" /> Collaboration & Room Tools
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/settings/calls')}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-500/10 dark:hover:bg-indigo-500/20 hover:border-indigo-500/30 transition-all text-left space-y-2 group"
          >
            <Settings className="h-5 w-5 text-indigo-500 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">Device Settings</p>
              <p className="text-xs text-slate-500">Mic, Cam & Speaker test</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/calls/scheduled')}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:bg-purple-500/10 dark:hover:bg-purple-500/20 hover:border-purple-500/30 transition-all text-left space-y-2 group"
          >
            <Calendar className="h-5 w-5 text-purple-500 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">Scheduled Calls</p>
              <p className="text-xs text-slate-500">Upcoming calendar meetings</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/whiteboard')}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:bg-pink-500/10 dark:hover:bg-pink-500/20 hover:border-pink-500/30 transition-all text-left space-y-2 group"
          >
            <Presentation className="h-5 w-5 text-pink-500 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">Live Whiteboard</p>
              <p className="text-xs text-slate-500">Realtime canvas drawing</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/files')}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-500/10 dark:hover:bg-emerald-500/20 hover:border-emerald-500/30 transition-all text-left space-y-2 group"
          >
            <Layers className="h-5 w-5 text-emerald-500 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">File Hub</p>
              <p className="text-xs text-slate-500">Shared room attachments</p>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Rooms Section */}
      {recentRooms.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Clock className="h-5 w-5 text-purple-500" /> Recent Rooms
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {recentRooms.map((code) => (
              <div
                key={code}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="font-mono text-sm font-semibold">Code: {code}</span>
                <button
                  onClick={() => navigate(`/room/${code}`)}
                  className="px-3 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  Rejoin <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── MODAL 1: INSTANT MEETING CREATION WIZARD ─── */}
      {showWizard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-6 text-slate-900 dark:text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">New Meeting Options</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Configure room rules and security before creating
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWizard(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleWizardSubmit} className="space-y-5">
              {/* Meeting Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Meeting Title
                </label>
                <input
                  type="text"
                  value={wizardSettings.title}
                  onChange={(e) =>
                    setWizardSettings((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Daily Standup"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Security & Access */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-indigo-500" /> Access & Security
                </h4>

                {/* Waiting Room Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="text-sm font-semibold">Enable Waiting Room</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Host must admit participants manually
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={wizardSettings.waitingRoom}
                    onChange={(e) =>
                      setWizardSettings((prev) => ({ ...prev, waitingRoom: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-indigo-600 cursor-pointer"
                  />
                </div>

                {/* Passcode Input */}
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex items-center gap-2">
                    <Key className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-semibold">Passcode Protection</span>
                  </div>
                  <input
                    type="text"
                    value={wizardSettings.passcode}
                    onChange={(e) =>
                      setWizardSettings((prev) => ({ ...prev, passcode: e.target.value }))
                    }
                    placeholder="Set passcode (Optional)"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Participant Entry Rules */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <VolumeX className="h-3.5 w-3.5 text-pink-500" /> Participant Entry Rules
                </h4>

                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    <VolumeX className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-semibold">Mute Participants on Entry</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={wizardSettings.muteOnEntry}
                    onChange={(e) =>
                      setWizardSettings((prev) => ({ ...prev, muteOnEntry: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    <VideoOff className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-semibold font-medium">Turn Off Video on Entry</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={wizardSettings.videoOffOnEntry}
                    onChange={(e) =>
                      setWizardSettings((prev) => ({ ...prev, videoOffOnEntry: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowWizard(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading.create}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  <Zap className="h-4 w-4" />
                  {loading.create ? 'Creating Room...' : 'Create Meeting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: CREATED ROOM / SHARE INVITATION ─── */}
      {createdRoomInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Check className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Meeting Created!</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Share details with participants or join now
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCreatedRoomInfo(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold">Title</span>
                <p className="text-base font-bold">{createdRoomInfo.title || 'Instant Meeting'}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400 font-sans">Room Code:</span>
                  <span className="font-bold text-indigo-500 tracking-wider">
                    {createdRoomInfo.roomCode}
                  </span>
                </div>

                {createdRoomInfo.settings?.passcode && (
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400 font-sans">Passcode:</span>
                    <span className="font-bold text-amber-500">
                      {createdRoomInfo.settings.passcode}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={copyCreatedRoomLink}
                  className="flex-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  {inviteCopied ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4 text-slate-400" />
                  )}
                  {inviteCopied ? 'Copied Link' : 'Copy Join Link'}
                </button>

                <button
                  onClick={copyFullInvitation}
                  className="flex-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Share2 className="h-4 w-4 text-indigo-500" />
                  Copy Invitation
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => {
                  const code = createdRoomInfo.roomCode;
                  setCreatedRoomInfo(null);
                  navigate(`/room/${code}`);
                }}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <ExternalLink className="h-4 w-4" />
                Enter Room Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 3: PASSCODE PROMPT FOR JOINING ─── */}
      {showPasscodePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Passcode Required</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Room {targetJoinCode} is password-protected
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPasscodePrompt(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleJoin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase">
                  Meeting Passcode
                </label>
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter passcode"
                  autoFocus
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono tracking-widest text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {passcodeError && (
                <p className="text-xs text-red-500 text-center font-medium">{passcodeError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasscodePrompt(false)}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading.join || !passcodeInput.trim()}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {loading.join ? 'Verifying...' : 'Unlock & Join'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
