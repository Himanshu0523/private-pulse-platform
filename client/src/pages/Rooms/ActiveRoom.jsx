import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import useWebRTC from "../../hooks/useWebRTC";
import useMeetingChat from "@/hooks/useMeetingChat";
import useParticipants from "@/hooks/useParticipants";
import { getRoom, leaveRoom } from "@/features/rooms/api/rooms";

// --- CORE UI ---
import TopBar from "@/components/Meetings/Core/TopBar";
import ControlBar from "@/components/Meetings/Core/ControlBar";
import MeetingLoading from "@/components/Meetings/Core/MeetingLoading";

// --- VIEWS ---
import VideoTile from "@/components/Meetings/Video/VideoTile";
import PresentationView from "@/components/Meetings/Video/PresentationView";
import WhiteboardView from "@/components/Meetings/Whiteboard/WhiteboardView";

// --- DRAWERS & MODALS ---
import ChatDrawer from "@/components/Meetings/Chat/ChatDrawer";
import ParticipantsDrawer from "@/components/Meetings/Participants/ParticipantsDrawer";
import FilesDrawer from "@/components/Meetings/Files/FileDrawer";
import NotesDrawer from "@/components/Meetings/Notes/NotesDrawer";
import ReactionsPanel from "@/components/Meetings/Reactions/ReactionsPanel";
import ScreenShareModal from "@/components/Meetings/ScreenShare/ScreenShareModal";
import ScreenShareControls from "@/components/Meetings/ScreenShare/ScreenShareControls";
import RecordingModal from "@/components/Meetings/Recording/RecordingModal";

export default function ActiveRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // ─── SFU WEBRTC (via Mediasoup) ──────────────────────────────────────────────
  const {
    localStream,
    remoteStreams,   // { [producerId]: { stream, isScreen, socketId, userId, user } }
    screenStream,
    hangUp,
    toggleMute,
    toggleVideo,
    isMuted,
    isVideoOff,
    startScreenShare,
    stopScreenShare,
  } = useWebRTC(roomCode);

  // ─── CHAT ────────────────────────────────────────────────────────────────────
  const { messages, sendMessage } = useMeetingChat(roomCode);

  // ─── PARTICIPANTS ─────────────────────────────────────────────────────────────
  const { participants, hostId, muteParticipant, removeParticipant, muteAll } =
    useParticipants(roomCode);

  // ─── ROOM META ────────────────────────────────────────────────────────────────
  const [room, setRoom] = useState(null);
  useEffect(() => {
    getRoom(roomCode)
      .then((data) => setRoom(data))
      .catch(() => navigate("/rooms"));
  }, [roomCode, navigate]);

  // ─── UI STATE ─────────────────────────────────────────────────────────────────
  const [layout, setLayout] = useState("Gallery");
  const [isWhiteboardActive, setIsWhiteboardActive] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState([]);

  const [screenShareModalOpen, setScreenShareModalOpen] = useState(false);
  const [recordingModalOpen, setRecordingModalOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration] = useState("00:00");
  const [sharedFiles, setSharedFiles] = useState([]);

  // ─── HANDLERS ────────────────────────────────────────────────────────────────
  const handleLeave = async () => {
    hangUp();
    try { await leaveRoom(roomCode); } catch { /* gracefully ignore leave errors */ }
    navigate("/rooms");
  };

  const handleStartScreenShare = async () => {
    setScreenShareModalOpen(false);
    await startScreenShare();
    setLayout("Presentation");
  };

  const handleStopScreenShare = () => {
    stopScreenShare();
    setLayout("Gallery");
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setSharedFiles((prev) => [
      ...prev,
      { id: Date.now(), name: file.name, progress: 100, uploading: false, senderName: "You" },
    ]);
  };

  const handleSendReaction = (emoji) => {
    const newReaction = {
      id: Date.now() + Math.random(),
      emoji,
      left: Math.floor(Math.random() * 60 + 20), // 20% to 80% horizontal offset
    };
    setFloatingReactions((prev) => [...prev, newReaction]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== newReaction.id));
    }, 2800);
  };

  // ─── LOADING GUARD ────────────────────────────────────────────────────────────
  if (!localStream) {
    return <MeetingLoading status="Connecting to room…" />;
  }

  // ─── BUILD VIDEO TILE LIST ────────────────────────────────────────────────────
  const remoteEntries = Object.entries(remoteStreams || {});
  const seenSockets = new Set();
  const remoteTiles = [];
  for (const [producerId, data] of remoteEntries) {
    if (data.isScreen) continue;
    if (!seenSockets.has(data.socketId)) {
      seenSockets.add(data.socketId);
      remoteTiles.push({ producerId, ...data });
    }
  }

  const activeSpeakerId = remoteTiles[0]?.socketId || "local";

  // ─── MAIN RENDER ─────────────────────────────────────────────────────────────
  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-slate-950 text-white select-none">

      {/* 1. TOP BAR */}
      <TopBar
        roomCode={roomCode}
        isRecording={isRecording}
        recordingDuration={recordingDuration}
        meetingTitle={room?.meetingTitle || "Pulse Meeting"}
      />

      {/* 2. LAYOUT ROUTING */}
      {isWhiteboardActive ? (

        <WhiteboardView
          roomCode={roomCode}
          localStream={localStream}
          remoteStreams={remoteStreams}
          onCloseWhiteboard={() => setIsWhiteboardActive(false)}
        />

      ) : layout === "Presentation" ? (

        <PresentationView
          sharedScreenStream={screenStream}
          presenterId={activeSpeakerId}
          localStream={localStream}
          remoteStreams={remoteStreams}
          isLocalSharing={true}
        />

      ) : (

        /* ── Gallery View ── */
        <div className="flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6 bg-slate-950">
          <div
            className="grid h-full w-full max-w-7xl auto-rows-fr gap-4"
            style={{
              gridTemplateColumns:
                remoteTiles.length === 0
                  ? "1fr"
                  : remoteTiles.length === 1
                  ? "repeat(2, 1fr)"
                  : "repeat(auto-fit, minmax(280px, 1fr))",
            }}
          >
            {/* Local tile */}
            <VideoTile
              stream={localStream}
              userName={user?.displayName || "You"}
              isLocal={true}
              muted={isMuted}
              isVideoOff={isVideoOff}
            />

            {/* Remote tiles — one per participant */}
            {remoteTiles.map(({ producerId, stream, user: remoteUser, userId }) => (
              <VideoTile
                key={producerId}
                stream={stream}
                userName={remoteUser?.displayName || userId || "Participant"}
                muted={false}
                isVideoOff={false}
              />
            ))}
          </div>
        </div>
      )}

      {/* Floating screen-share controls */}
      {layout === "Presentation" && (
        <ScreenShareControls
          onStopSharing={handleStopScreenShare}
          onToggleAnnotation={() => {}}
          annotationActive={false}
        />
      )}

      {/* Floating Animated Reactions */}
      <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        {floatingReactions.map((r) => (
          <div
            key={r.id}
            style={{ left: `${r.left}%` }}
            className="absolute bottom-20 text-4xl animate-bounce drop-shadow-xl transition-all duration-1000"
          >
            {r.emoji}
          </div>
        ))}
      </div>

      {/* Reactions Selector Popup */}
      <ReactionsPanel
        isOpen={reactionsOpen}
        onSelect={handleSendReaction}
        onClose={() => setReactionsOpen(false)}
      />

      {/* 3. BOTTOM CONTROL BAR */}
      <ControlBar
        isMuted={isMuted}
        toggleMute={toggleMute}
        isVideoOff={isVideoOff}
        toggleVideo={toggleVideo}
        onEndCall={handleLeave}
        unreadChats={messages.length}
        chatOpen={chatOpen}
        onToggleChat={() => setChatOpen(!chatOpen)}
        participantsOpen={participantsOpen}
        onToggleParticipants={() => setParticipantsOpen(!participantsOpen)}
        filesOpen={filesOpen}
        onToggleFiles={() => setFilesOpen(!filesOpen)}
        notesOpen={notesOpen}
        onToggleNotes={() => setNotesOpen(!notesOpen)}
        isSharingScreen={layout === "Presentation"}
        onShareScreen={() => {
          if (layout === "Presentation") {
            handleStopScreenShare();
          } else {
            setScreenShareModalOpen(true);
          }
        }}
        isWhiteboardActive={isWhiteboardActive}
        onWhiteboard={() => setIsWhiteboardActive(!isWhiteboardActive)}
        isRecording={isRecording}
        onRecord={() => setRecordingModalOpen(true)}
        onToggleReactions={() => setReactionsOpen(!reactionsOpen)}
      />

      {/* 4. DRAWERS */}
      <ChatDrawer
        roomCode={roomCode}
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={messages}
        onSend={sendMessage}
        privateMessages={[]}
        activePrivateChat={null}
        onOpenPrivateChat={() => {}}
        onClosePrivateChat={() => {}}
        onSendPrivate={() => {}}
        participants={participants}
        currentUserId={user?.id}
      />

      <ParticipantsDrawer
        isOpen={participantsOpen}
        onClose={() => setParticipantsOpen(false)}
        participants={participants}
        hostId={hostId}
        currentUserId={user?.id}
        onMute={muteParticipant}
        onRemove={removeParticipant}
        onMuteAll={muteAll}
      />

      <FilesDrawer
        isOpen={filesOpen}
        onClose={() => setFilesOpen(false)}
        files={sharedFiles}
        onUpload={handleFileUpload}
      />

      <NotesDrawer
        isOpen={notesOpen}
        onClose={() => setNotesOpen(false)}
        roomCode={roomCode}
      />

      {/* 5. MODALS */}
      {screenShareModalOpen && (
        <ScreenShareModal
          onShare={handleStartScreenShare}
          onClose={() => setScreenShareModalOpen(false)}
        />
      )}

      {recordingModalOpen && (
        <RecordingModal
          isRecording={isRecording}
          onStart={() => setIsRecording(true)}
          onStop={() => setIsRecording(false)}
          onClose={() => setRecordingModalOpen(false)}
        />
      )}

    </div>
  );
}