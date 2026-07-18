import VideoTile from "./VideoTile";

export default function SpeakerView({
  localStream,
  remoteStreams,
  activeSpeakerId,
  allParticipants,
}) {
  const activeStream =
    activeSpeakerId === "local" ? localStream : remoteStreams[activeSpeakerId];
  const otherStreams = Object.entries(remoteStreams).filter(
    ([id]) => id !== activeSpeakerId,
  );

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1">
        {activeStream && (
          <VideoTile
            stream={activeStream}
            userName={
              activeSpeakerId === "local" ? "You" : `User ${activeSpeakerId}`
            }
            large
          />
        )}
      </div>
      <div className="flex gap-2 p-2 overflow-x-auto bg-black/30">
        {otherStreams.map(([id, stream]) => (
          <div key={id} className="w-40 flex-shrink-0">
            <VideoTile stream={stream} userName={`User ${id}`} />
          </div>
        ))}
        {localStream && activeSpeakerId !== "local" && (
          <div className="w-40 flex-shrink-0">
            <VideoTile stream={localStream} userName="You" muted />
          </div>
        )}
      </div>
    </div>
  );
}
