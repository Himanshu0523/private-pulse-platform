
import { useState, useEffect, useCallback } from 'react';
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
  Paperclip,
} from 'lucide-react';

export default function RoomsHub() {
  const { user } = useAuth();
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [personalRoom, setPersonalRoom] = useState(null);
  const [copied, setCopied] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [recentRooms, setRecentRooms] = useState(() => {
    try {
      const saved = localStorage.getItem('recent_rooms');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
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

  const saveRecentRoom = useCallback((code) => {
    if (!code) return;
    setRecentRooms((prev) => {
      const updated = [code, ...prev.filter((c) => c !== code)].slice(0, 5);
      try {
        localStorage.setItem('recent_rooms', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  }, []);

  const fetchPersonalRoom = useCallback(async () => {
    try {
      const { room } = await getOrCreatePersonalRoom();
      setPersonalRoom(room);
    } catch (err) {
      console.error('Failed to load personal room', err);
    }
  }, []);

  // Fetch personal room on mount
  useEffect(() => {
    let isMounted = true;
    const timer = setTimeout(() => {
      if (isMounted) {
        fetchPersonalRoom();
      }
    }, 0);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [fetchPersonalRoom]);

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
    <div className="w-full max-w-7xl mx-auto min-h-full flex flex-col p-3 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 overflow-y-auto animate-fadeInUp text-[var(--pulse-text-primary)]">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 sm:p-8 shadow-md transition-colors duration-200">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-[var(--pulse-primary)]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-32 -mb-16 w-48 h-48 rounded-full bg-[var(--pulse-cyan)]/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary)] border border-[var(--pulse-primary)]/20 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-[var(--pulse-primary)]" />
            Video calls
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--pulse-text-primary)] tracking-tight flex items-center gap-3">
            <Video className="h-7 w-7 text-[var(--pulse-primary)]" />
            Meet face to face
          </h1>
          <p className="text-[var(--pulse-text-secondary)] text-sm leading-relaxed max-w-2xl">
            Start a meeting in one click, join with a code, or drop into your personal room anytime.
          </p>
        </div>
      </div>

      {/* Quick Action Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* Instant Meeting Card */}
        <div className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="h-12 w-12 rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] flex items-center justify-center">
              <Zap className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-[var(--pulse-text)]">Start a meeting now</h2>
            <p className="text-xs text-[var(--pulse-text-secondary)]">
              Set a passcode or waiting room if you want extra control.
            </p>
          </div>
          <button
            onClick={handleOpenWizard}
            disabled={loading.create}
            className="w-full py-3 px-4 rounded-xl bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-[var(--pulse-primary)]/20 border-none disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            Start meeting
          </button>
        </div>

        {/* Personal Room Card */}
        <div className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="h-12 w-12 rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] flex items-center justify-center">
              <Home className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-[var(--pulse-text)]">Your room, always open</h2>
            <p className="text-xs text-[var(--pulse-text-secondary)]">
              Share the link anytime and anyone can drop in.
            </p>
            {personalRoom && (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--pulse-surface-hover)] text-xs font-mono text-[var(--pulse-text)] border border-[var(--pulse-border-subtle)]">
                <span className="truncate text-[var(--pulse-primary-hover)] font-medium">
                  {`${window.location.hostname}/r/${personalRoom.roomCode.toLowerCase()}`}
                </span>
                <button
                  onClick={copyPersonalLink}
                  className="p-1 rounded hover:bg-[var(--pulse-surface)] text-[var(--pulse-text-muted)] hover:text-[var(--pulse-text)] transition-colors cursor-pointer"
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
            className="w-full py-3 px-4 rounded-xl bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-surface)] text-[var(--pulse-text)] font-bold text-sm flex items-center justify-center gap-2 border border-[var(--pulse-border-subtle)] transition-all cursor-pointer disabled:opacity-50"
          >
            <Home className="h-4 w-4 text-[var(--pulse-primary-hover)]" />
            {loading.personal ? 'Opening Room...' : 'Enter Personal Room'}
          </button>
        </div>

        {/* Join Room Card */}
        <div className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="h-12 w-12 rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] flex items-center justify-center">
              <LogIn className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-[var(--pulse-text)]">Join with a code</h2>
            <p className="text-xs text-[var(--pulse-text-secondary)]">
              Enter the code from your host to jump straight in.
            </p>
          </div>
          <form onSubmit={handleJoin} className="space-y-3">
            <input
              type="text"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value)}
              placeholder="Enter room code"
              maxLength={10}
              className="w-full py-2.5 px-3 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] text-center font-mono uppercase tracking-widest text-sm text-[var(--pulse-text)] placeholder:text-[var(--pulse-text-muted)] focus:outline-none focus:border-[var(--pulse-primary)]"
            />
            <button
              type="submit"
              disabled={loading.join || !roomCodeInput.trim()}
              className="w-full py-3 px-4 rounded-xl bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer border-none disabled:opacity-50"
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

      {/* Call & Meeting Tools Navigation Bar */}
      <div className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--pulse-text)]">
          <Layers className="h-5 w-5 text-[var(--pulse-primary-hover)]" /> Meeting & call tools
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/settings/calls')}
            className="p-4 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-primary)]/40 transition-all text-left space-y-2 group cursor-pointer"
          >
            <Settings className="h-5 w-5 text-[var(--pulse-primary-hover)] group-hover:scale-105 transition-transform" />
            <div>
              <p className="text-sm font-semibold text-[var(--pulse-text)]">Device Settings</p>
              <p className="text-xs text-[var(--pulse-text-secondary)]">Mic, Cam & Speaker test</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/calls/scheduled')}
            className="p-4 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-primary)]/40 transition-all text-left space-y-2 group cursor-pointer"
          >
            <Calendar className="h-5 w-5 text-[var(--pulse-primary-hover)] group-hover:scale-105 transition-transform" />
            <div>
              <p className="text-sm font-semibold text-[var(--pulse-text)]">Scheduled Calls</p>
              <p className="text-xs text-[var(--pulse-text-secondary)]">Upcoming calendar meetings</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/whiteboard')}
            className="p-4 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-primary)]/40 transition-all text-left space-y-2 group cursor-pointer"
          >
            <Presentation className="h-5 w-5 text-[var(--pulse-primary-hover)] group-hover:scale-105 transition-transform" />
            <div>
              <p className="text-sm font-semibold text-[var(--pulse-text)]">Live Whiteboard</p>
              <p className="text-xs text-[var(--pulse-text-secondary)]">Realtime canvas drawing</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/files')}
            className="p-4 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-primary)]/40 transition-all text-left space-y-2 group cursor-pointer"
          >
            <Paperclip className="h-5 w-5 text-[var(--pulse-primary-hover)] group-hover:scale-105 transition-transform" />
            <div>
              <p className="text-sm font-semibold text-[var(--pulse-text)]">Files</p>
              <p className="text-xs text-[var(--pulse-text-secondary)]">Shared room attachments</p>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Rooms Section */}
      {recentRooms.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-surface/50 dark:bg-surface2/50 backdrop-blur-xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-text">
            <Clock className="h-5 w-5 text-purple-500" /> Recent Rooms
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {recentRooms.map((code) => (
              <div
                key={code}
                className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface2 hover:bg-surface transition-colors"
              >
                <span className="font-mono text-sm font-semibold text-text">Code: {code}</span>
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
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-6 text-text max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text">New Meeting Options</h3>
                  <p className="text-xs text-muted">
                    Configure room rules and security before creating
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWizard(false)}
                className="p-1 rounded-lg text-muted hover:text-text hover:bg-surface2 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleWizardSubmit} className="space-y-5">
              {/* Meeting Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Meeting Title
                </label>
                <input
                  type="text"
                  value={wizardSettings.title}
                  onChange={(e) =>
                    setWizardSettings((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Daily Standup"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-surface2 text-sm text-text placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Security & Access */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-indigo-500" /> Access & Security
                </h4>

                {/* Waiting Room Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface2">
                  <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="text-sm font-semibold text-text">Enable Waiting Room</p>
                      <p className="text-xs text-muted">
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
                <div className="p-3 rounded-xl border border-border bg-surface2 space-y-2">
                  <div className="flex items-center gap-2">
                    <Key className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-semibold text-text">Passcode Protection</span>
                  </div>
                  <input
                    type="text"
                    value={wizardSettings.passcode}
                    onChange={(e) =>
                      setWizardSettings((prev) => ({ ...prev, passcode: e.target.value }))
                    }
                    placeholder="Set passcode (Optional)"
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-mono text-text placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Participant Entry Rules */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <VolumeX className="h-3.5 w-3.5 text-pink-500" /> Participant Entry Rules
                </h4>

                <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface2">
                  <div className="flex items-center gap-3">
                    <VolumeX className="h-4 w-4 text-muted" />
                    <span className="text-sm font-semibold text-text">Mute Participants on Entry</span>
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

                <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface2">
                  <div className="flex items-center gap-3">
                    <VideoOff className="h-4 w-4 text-muted" />
                    <span className="text-sm font-semibold text-text">Turn Off Video on Entry</span>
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
              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowWizard(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-muted hover:text-text hover:bg-surface2 transition-colors"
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
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-6 text-text">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Check className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text">Meeting Created!</h3>
                  <p className="text-xs text-muted">
                    Share details with participants or join now
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCreatedRoomInfo(null)}
                className="p-1 rounded-lg text-muted hover:text-text hover:bg-surface2 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-xs text-muted uppercase font-semibold">Title</span>
                <p className="text-base font-bold text-text">{createdRoomInfo.title || 'Instant Meeting'}</p>
              </div>

              <div className="p-3 rounded-xl bg-surface2 border border-border/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-muted font-sans">Room Code:</span>
                  <span className="font-bold text-indigo-500 tracking-wider">
                    {createdRoomInfo.roomCode}
                  </span>
                </div>

                {createdRoomInfo.settings?.passcode && (
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-muted font-sans">Passcode:</span>
                    <span className="font-bold text-amber-500">
                      {createdRoomInfo.settings.passcode}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={copyCreatedRoomLink}
                  className="flex-1 py-2 px-3 rounded-xl border border-border bg-surface2 hover:bg-surface text-xs font-medium text-text flex items-center justify-center gap-1.5 transition-colors"
                >
                  {inviteCopied ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4 text-muted" />
                  )}
                  {inviteCopied ? 'Copied Link' : 'Copy Join Link'}
                </button>

                <button
                  onClick={copyFullInvitation}
                  className="flex-1 py-2 px-3 rounded-xl border border-border bg-surface2 hover:bg-surface text-xs font-medium text-text flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Share2 className="h-4 w-4 text-indigo-500" />
                  Copy Invitation
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-border">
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
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-5 text-text">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-text">Passcode Required</h3>
                  <p className="text-xs text-muted">
                    Room {targetJoinCode} is password-protected
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPasscodePrompt(false)}
                className="p-1 rounded-lg text-muted hover:text-text hover:bg-surface2 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleJoin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted uppercase">
                  Meeting Passcode
                </label>
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter passcode"
                  autoFocus
                  className="w-full px-3 py-2 rounded-xl border border-border bg-surface2 text-center font-mono tracking-widest text-sm text-text focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {passcodeError && (
                <p className="text-xs text-red-500 text-center font-medium">{passcodeError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasscodePrompt(false)}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-muted hover:text-text hover:bg-surface2"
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
