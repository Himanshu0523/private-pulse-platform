import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMessages } from "@/features/chat/hooks/useMessages";
import { useTyping } from "@/features/chat/hooks/useTyping";
import { useAuth } from "@/hooks/useAuth";
import {
  PaperAirplaneIcon,
  PaperClipIcon,
  ArrowLeftIcon,
  PhoneIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/outline";
import { useCall } from "@/features/calls/hooks/useCall";
import Spinner from "@/components/ui/Spinner";

export default function DirectChatPage() {
  const { conversationId } = useParams();
  const { messages, loading, send } = useMessages(conversationId);
  const emitTyping = useTyping(conversationId);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const { startCall } = useCall();
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;

    if (file) {
      // File upload requires FormData + HTTP
      const formData = new FormData();
      formData.append("conversationId", conversationId);
      formData.append("text", text);
      formData.append("file", file);
      formData.append(
        "type",
        file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("video/")
            ? "video"
            : "file",
      );
      send(formData);
    } else {
      // Text-only message — send via socket for speed
      send({ text, replyTo: null });
    }

    setText("");
    setFile(null);
  };

  if (loading && messages.length === 0) return <Spinner />;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-3 border-b">
        <button
          onClick={() => navigate("/chat")}
          className="p-1 rounded hover:bg-gray-100"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <h2 className="font-semibold flex-1">Chat</h2>

        {/* Call Buttons */}
        <button
          onClick={() => startCall({ conversationId, type: "audio" })}
          className="p-2 rounded-full hover:bg-gray-100"
        >
          <PhoneIcon className="h-5 w-5 text-gray-600" />
        </button>
        <button
          onClick={() => startCall({ conversationId, type: "video" })}
          className="p-2 rounded-full hover:bg-gray-100"
        >
          <VideoCameraIcon className="h-5 w-5 text-gray-600" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && !loading && (
          <p className="text-center text-gray-400 mt-8">
            No messages yet. Say hello! 👋
          </p>
        )}
        {messages.map((msg) => {
          const isMine = (msg.sender?._id || msg.sender) === currentUserId;
          return (
            <div
              key={msg._id}
              className={`flex ${isMine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-lg px-4 py-2 ${isMine ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200"}`}
              >
                {msg.type === "text" || !msg.type ? (
                  <p>{msg.text}</p>
                ) : msg.type === "image" ? (
                  <img
                    src={msg.fileUrl}
                    alt="shared"
                    className="max-w-full rounded"
                  />
                ) : msg.type === "video" ? (
                  <video
                    src={msg.fileUrl}
                    controls
                    className="max-w-full rounded"
                  />
                ) : msg.type === "file" ? (
                  <a
                    href={msg.fileUrl}
                    download
                    className="text-blue-200 underline"
                  >
                    {msg.fileMeta?.originalName || "Download File"}
                  </a>
                ) : (
                  <p>{msg.text}</p>
                )}
                <div className="flex justify-end items-center gap-1 text-xs mt-1 opacity-75">
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {isMine && (
                    <span>
                      {msg.status === "read"
                        ? "✓✓"
                        : msg.status === "delivered"
                          ? "✓✓"
                          : msg.status === "sending"
                            ? "⏳"
                            : "✓"}
                    </span>
                  )}
                  {msg.editedAt && <span className="italic">edited</span>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 p-3 border-t"
      >
        <label className="cursor-pointer">
          <input
            type="file"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0])}
          />
          <PaperClipIcon className="h-5 w-5 text-gray-500 hover:text-gray-700" />
        </label>
        {file && (
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded truncate max-w-[120px]">
            {file.name}
          </span>
        )}
        <input
          type="text"
          placeholder="Type a message..."
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            emitTyping();
          }}
          className="flex-1 border rounded-lg px-3 py-2 focus:outline-none dark:bg-gray-800 dark:border-gray-700"
        />
        <button
          type="submit"
          disabled={!text.trim() && !file}
          className="text-blue-600 disabled:text-gray-400"
        >
          <PaperAirplaneIcon className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
