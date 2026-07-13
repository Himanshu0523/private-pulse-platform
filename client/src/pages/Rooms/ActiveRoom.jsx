import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useWebRTC from '../../hooks/useWebRTC';
import useMeetingChat from '@/hooks/useMeetingChat';
import useParticipants from '@/hooks/useParticipants';
import { getRoom, leaveRoom } from '@/features/rooms/api/rooms';
import VideoTile from '@/components/Meetings/VideoTile';
import TopBar from '@/components/Meetings/TopBar';
import ControlBar from '@/components/Meetings/ControlBar';
import ChatDrawer from '@/components/Meetings/ChatDrawer';
import ParticipantsDrawer from '@/components/Meetings/ParticipantsDrawer';
import ReactionsPanel from '@/components/Meetings/ReactionsPanel';
import ScreenShareModal from '@/components/Meetings/ScreenShareModal';
import InviteModal from '@/components/Meetings/InviteModal';
import WaitingRoom from '@/components/Meetings/WaitingRoom';
import NotesDrawer from '@/components/Meetings/NotesDrawer';
import { PollCreateModal } from '@/components/Meetings/PollModal';
import SettingsDrawer from '@/components/Meetings/SettingsDrawer';
import MoreMenu from '@/components/Meetings/MoreMenu';
import LayoutSwitcher from '@/components/Meetings/LayoutSwitcher';
import SpeakerView from '@/components/Meetings/SpeakerView';
import PresentationView from '@/components/Meetings/PresentationView';
import HandRaiseNotification from '@/components/Meetings/HandRaiseNotification';
import WaitingRoomManager from '@/components/Meetings/WaitingRoomManager';
import FilesTab from '@/components/Meetings/FilesTab';
import ScreenShareControls from '@/components/Meetings/ScreenShareControls';
import AnnotationToolbar from '@/components/Meetings/AnnotationToolbar';
import RemoteControlBanner from '@/components/Meetings/RemoteControlBanner';
import LockMeetingToggle from '@/components/Meetings/LockMeetingToggle';
import LiveCaptionsOverlay from '@/components/Meetings/LiveCaptionsOverlay';
import NetworkQualityPopup from '@/components/Meetings/NetworkQualityPopup';

export default function ActiveRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    localStream,
    remoteStreams,
    screenStream,
    startMedia,
    hangUp,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    isMuted,
    isVideoOff,
  } = useWebRTC(roomCode);

  const {
    messages,
    sendMessage,
    sendPrivateMessage,
    privateMessages,
    openPrivateChat,
    closePrivateChat,
    activePrivateChat,
  } = useMeetingChat(roomCode);

  const {
    participants,
    hostId,
    lowerHand,
    raiseHand,
    muteParticipant,
    removeParticipant,
    waitingRoomUsers,
    admitWaitingUser,
    admitAllWaitingUsers,
    removeWaitingUser,
  } = useParticipants(roomCode);

  const [room, setRoom] = useState(null);
  const [layout, setLayout] = useState('Gallery');
  const [chatOpen, setChatOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [screenShareModal, setScreenShareModal] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [annotationActive, setAnnotationActive] = useState(false);
  const [remoteControl, setRemoteControl] = useState(null);
  const [captionsVisible, setCaptionsVisible] = useState(false);
  const [captions, setCaptions] = useState({ text: '', speaker: '' });
  const [networkQuality, setNetworkQuality] = useState('good');
  const [sharedFiles, setSharedFiles] = useState([]);

  const handRaiseQueue = participants.filter(p => p.handRaised);
  const isHost = user?.id === hostId;
  
  useEffect(() => {
    startMedia();
    getRoom(roomCode)
      .then((data) => {
        setRoom(data);
        if (data.settings?.locked) setIsLocked(true);
      })
      .catch(() => navigate('/rooms'));
  }, [roomCode]);

  const handleLayoutChange = (newLayout) => setLayout(newLayout);

  const toggleLock = () => {
    // socket emit to backend to toggle lock
    setIsLocked((prev) => !prev);
  };

  const handleScreenShare = async (type, audio) => {
    setScreenShareModal(false);
    await startScreenShare(); // simplified
    setLayout('Presentation');
  };

  const handleStopScreenShare = () => {
    stopScreenShare();
    setLayout('Gallery');
  };

  const handleToggleRecording = () => setIsRecording((prev) => !prev);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    // Upload logic (socket or API) – update sharedFiles state
    setSharedFiles((prev) => [
      ...prev,
      { id: Date.now(), name: file.name, progress: 0, uploading: true },
    ]);
    // Simulate upload progress (implement real upload later)
  };

  const handleLeave = async () => {
    hangUp();
    await leaveRoom(roomCode);
    navigate('/rooms');
  };

  const handleEndMeeting = () => {
    if (window.confirm('End meeting for all participants?')) {
      // socket emit to end meeting
      hangUp();
      leaveRoom(roomCode).then(() => navigate('/rooms'));
    }
  };

  if (!localStream)
    return (
      <div className="h-screen bg-gray-900 flex items-center justify-center text-white">
        Loading media...
      </div>
    );

  if (isWaiting)
    return (
      <WaitingRoom
        onLeave={() => {
          hangUp();
          leaveRoom(roomCode);
          navigate('/rooms');
        }}
      />
    );

  const activeSpeakerId = Object.keys(remoteStreams)[0] || 'local';

  return (
    <div className="h-screen bg-gray-900 relative overflow-hidden">
      {/* Top bar */}
      <TopBar
        roomCode={roomCode}
        isRecording={isRecording}
        meetingTitle={room?.meetingTitle}
      >
        <NetworkQualityPopup
          quality={networkQuality}
          onClose={() => {}}
        />
      </TopBar>

      {/* Video layout */}
      {layout === 'Gallery' && (
        <div className="h-[calc(100%-64px)] flex items-center justify-center p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full h-full auto-rows-fr">
            {localStream && <VideoTile stream={localStream} muted userName="You" />}
            {Object.entries(remoteStreams).map(([id, stream]) => (
              <VideoTile key={id} stream={stream} userName={`User ${id}`} />
            ))}
          </div>
        </div>
      )}

      {layout === 'Speaker' && (
        <SpeakerView
          localStream={localStream}
          remoteStreams={remoteStreams}
          activeSpeakerId={activeSpeakerId}
        />
      )}

      {layout === 'Presentation' && (
        <PresentationView
          sharedScreenStream={screenStream}
          presenterId={activeSpeakerId}
          localStream={localStream}
          remoteStreams={remoteStreams}
        />
      )}

      {/* Hand raise notification */}
      {handRaiseQueue.length > 0 && (
        <HandRaiseNotification
          userName={handRaiseQueue[0].user?.displayName}
          onLowerHand={() => lowerHand(handRaiseQueue[0].userId)}
          isHost={isHost}
        />
      )}

      {/* Waiting room manager (host) */}
      {isHost && (
        <WaitingRoomManager
          waitingUsers={waitingRoomUsers}
          onAdmit={admitWaitingUser}
          onAdmitAll={admitAllWaitingUsers}
          onRemove={removeWaitingUser}
        />
      )}

      {/* Screen sharing controls */}
      {screenStream && (
        <>
          <ScreenShareControls
            onStopSharing={handleStopScreenShare}
            isHost={isHost}
            onToggleAnnotation={() => setAnnotationActive((prev) => !prev)}
            annotationActive={annotationActive}
            onRequestRemoteControl={() => {}}
            remoteControlActive={!!remoteControl}
          />
          {annotationActive && (
            <AnnotationToolbar
              onToolChange={() => {}}
              onClear={() => {}}
            />
          )}
          {remoteControl && (
            <RemoteControlBanner
              controllerName={remoteControl.name}
              onRevoke={() => setRemoteControl(null)}
            />
          )}
        </>
      )}

      {/* Live captions */}
      <LiveCaptionsOverlay
        captions={captions}
        visible={captionsVisible}
      />

      {/* Bottom control bar */}
      <ControlBar
        isMuted={isMuted}
        toggleMute={toggleMute}
        isVideoOff={isVideoOff}
        toggleVideo={toggleVideo}
        onEndCall={handleLeave}
        onToggleChat={() => setChatOpen(!chatOpen)}
        unreadChats={messages.length} // simplified
        onToggleParticipants={() => setParticipantsOpen(!participantsOpen)}
        onToggleReactions={() => setReactionsOpen(!reactionsOpen)}
        onShareScreen={() => setScreenShareModal(true)}
        onWhiteboard={() => navigate(`/whiteboard/${roomCode}`)}
        onMore={() => {}}
      >
        <LayoutSwitcher
          currentLayout={layout}
          onLayoutChange={handleLayoutChange}
          isHost={isHost}
        />
        <LockMeetingToggle
          isLocked={isLocked}
          onToggle={toggleLock}
          isHost={isHost}
        />
      </ControlBar>

      {/* More menu (bottom right) */}
      <div className="absolute bottom-20 right-4 z-40">
        <MoreMenu
          onSettings={() => setSettingsOpen(true)}
          onNotes={() => setNotesOpen(true)}
          onPolls={() => setPollModalOpen(true)}
          onRecord={handleToggleRecording}
          onEndMeeting={handleEndMeeting}
        />
      </div>

      {/* Drawers */}
      <ChatDrawer
        roomCode={roomCode}
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={messages}
        onSend={sendMessage}
        privateMessages={privateMessages}
        activePrivateChat={activePrivateChat}
        onOpenPrivateChat={openPrivateChat}
        onClosePrivateChat={closePrivateChat}
        onSendPrivate={sendPrivateMessage}
        participants={participants}
      />

      <ParticipantsDrawer
        roomCode={roomCode}
        isOpen={participantsOpen}
        onClose={() => setParticipantsOpen(false)}
        participants={participants}
        hostId={hostId}
        currentUserId={user.id}
        onMute={muteParticipant}
        onRemove={removeParticipant}
        onRaiseHand={raiseHand}
        onLowerHand={lowerHand}
        waitingUsers={waitingRoomUsers}
        onAdmit={admitWaitingUser}
        onAdmitAll={admitAllWaitingUsers}
        onRemoveWaiting={removeWaitingUser}
        isHost={isHost}
      />

      <FilesTab
        files={sharedFiles}
        onUpload={handleFileUpload}
      />

      <ReactionsPanel
        isOpen={reactionsOpen}
        onSelect={() => setReactionsOpen(false)}
        onClose={() => setReactionsOpen(false)}
      />

      {screenShareModal && (
        <ScreenShareModal
          onShare={handleScreenShare}
          onClose={() => setScreenShareModal(false)}
        />
      )}
      {inviteOpen && (
        <InviteModal
          roomCode={roomCode}
          onClose={() => setInviteOpen(false)}
        />
      )}
      {notesOpen && (
        <NotesDrawer
          isOpen={notesOpen}
          onClose={() => setNotesOpen(false)}
        />
      )}
      {settingsOpen && (
        <SettingsDrawer
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {pollModalOpen && (
        <PollCreateModal
          roomCode={roomCode}
          onClose={() => setPollModalOpen(false)}
        />
      )}
    </div>
  );
}