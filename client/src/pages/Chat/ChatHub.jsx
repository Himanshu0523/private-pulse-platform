import { useState, useMemo } from 'react';
import { Link, Outlet, useParams, useNavigate } from 'react-router-dom';
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/hooks/useAuth';
import Spinner from '@/components/ui/Spinner';
import {
  Search,
  PanelLeft,
  MoreVertical,
  Plus,
  Check,
  Hash,
  Users,
  User
} from 'lucide-react';

export default function ChatHub() {
  const { data: conversations = [], isLoading, isError } = useConversations();
  const { user: currentUser } = useAuth();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  // Filter ONLY based on real conversation data from backend
  const filteredConversations = useMemo(() => {
    return conversations.filter(conv => {
      let name = conv.groupName || '';
      if (!name && conv.type === 'direct') {
        const other = conv.participants?.find(p => p.user?._id?.toString() !== currentUser?.id);
        name = other?.user?.displayName || other?.user?.email || 'Unknown';
      }
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [conversations, searchQuery, currentUser]);

  // Real computed stats (using only available properties)
  const unreadCount = filteredConversations.filter(c => {
    const other = c.participants?.find(p => p.user?._id?.toString() !== currentUser?.id);
    return !(other?.lastSeen && c.lastMessage?.createdAt 
      ? new Date(other.lastSeen) >= new Date(c.lastMessage.createdAt) 
      : false);
  }).length;

  const groupCount = filteredConversations.filter(c => c.type === 'group').length;

  if (isLoading) return <Spinner />;
  if (isError) return <div className="text-red-400 p-8 text-center bg-red-400/10 m-4 rounded-xl">Failed to load conversations.</div>;

  return (
    <div className="flex h-screen w-full bg-[#0b141a] overflow-hidden text-[#e9edef]">
      
      {/* Left Sidebar */}
      <div className={`w-full md:w-[400px] flex-shrink-0 flex flex-col border-r border-[#1f2e38] bg-[#111b21] h-full ${conversationId ? 'hidden md:flex' : 'flex'}`}>
        
        {/* 1. Header */}
        <div className="flex justify-between items-center px-4 py-3 h-[60px] shrink-0">
          <h1 className="text-xl font-normal text-[#e9edef]">Chats</h1>
          <div className="flex items-center gap-4 text-[#8696a0]">
            <button className="hover:text-[#e9edef] transition-colors">
              <MoreVertical className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* 2. Search */}
        <div className="px-4 pb-3 shrink-0">
          <div className="flex items-center bg-[#202c33] rounded-full px-4 py-2.5 gap-3">
            <Search className="h-5 w-5 text-[#8696a0]" />
            <input
              type="text"
              placeholder="Search or start a new chat"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-[#e9edef] placeholder-[#8696a0] outline-none text-sm font-light"
            />
          </div>
        </div>

        {/* 3. Filter Pills (Using real computed counts) */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto no-scrollbar shrink-0">
          <button className="px-3 py-1.5 rounded-full bg-[#2a3942] text-[#e9edef] text-sm whitespace-nowrap flex items-center gap-1.5 border border-[#2a3942]">
            All <span className="bg-[#00a884] text-[#111b21] text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full">{filteredConversations.length}</span>
          </button>
          <button className="px-3 py-1.5 rounded-full bg-transparent text-[#8696a0] border border-[#2a3942] hover:bg-[#2a3942] hover:text-[#e9edef] transition-colors text-sm whitespace-nowrap">
            Unread <span className="text-[#00a884] ml-1 text-xs">{unreadCount}</span>
          </button>
          <button className="px-3 py-1.5 rounded-full bg-transparent text-[#8696a0] border border-[#2a3942] hover:bg-[#2a3942] hover:text-[#e9edef] transition-colors text-sm whitespace-nowrap">
            Groups <span className="text-[#00a884] ml-1 text-xs">{groupCount}</span>
          </button>
          <button className="w-8 h-8 rounded-full bg-[#2a3942] text-[#e9edef] flex items-center justify-center hover:bg-[#3b5361] transition-colors shrink-0">
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* 4. Flat Chat List */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[#8696a0] space-y-2">
              <div className="bg-[#2a3942] p-4 rounded-full">
                <Users className="h-8 w-8" />
              </div>
              <p className="text-sm font-light">No chats found</p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              let name = 'Unknown';
              let avatarContent = null;
              let isGroup = conv.type === 'group';

              if (isGroup) {
                name = conv.groupName || 'Group';
                avatarContent = conv.groupAvatar ? (
                  <img src={conv.groupAvatar} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <Hash className="h-5 w-5 text-[#e9edef] opacity-80" />
                );
              } else {
                const other = conv.participants?.find(
                  (p) => p.user?._id?.toString() !== currentUser?.id
                );
                if (other?.user) {
                  name = other.user.displayName || other.user.email || 'Unknown';
                  avatarContent = other.user.avatar ? (
                    <img src={other.user.avatar} alt={name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[#e9edef] text-sm font-medium">{name[0].toUpperCase()}</span>
                  );
                }
              }

              // Strict real read-status logic. No mock numbers!
              const otherParticipant = conv.participants?.find(
                (p) => p.user?._id?.toString() !== currentUser?.id
              );
              const isRead = otherParticipant?.lastSeen && conv.lastMessage?.createdAt
                ? new Date(otherParticipant.lastSeen) >= new Date(conv.lastMessage.createdAt)
                : false;

              const lastMessageText = conv.lastMessage?.text || 'No messages yet';
              const lastMessageTime = conv.lastMessage?.createdAt || conv.updatedAt;
              const formattedTime = lastMessageTime 
                ? new Date(lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : '';

              const isActive = conv._id === conversationId;

              return (
                <Link
                  key={conv._id}
                  to={isGroup ? `/chat/group/${conv._id}` : `/chat/${conv._id}`}
                  className={`flex items-center gap-4 px-4 py-3 transition-colors cursor-pointer border-b border-[#1f2e38] ${
                    isActive ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                  }`}
                >
                  {/* Avatar */}
                  <div className="h-12 w-12 rounded-full bg-[#2a3942] flex items-center justify-center overflow-hidden flex-shrink-0">
                    {avatarContent}
                  </div>
                  
                  {/* Name & Message Area */}
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex justify-between items-center mb-0.5">
                      <h4 className="text-[17px] truncate text-[#e9edef]">
                        {name}
                      </h4>
                      <span className="text-[#8696a0] text-[12px] flex-shrink-0 ml-2">
                        {formattedTime}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <p className="text-[#8696a0] text-[14px] truncate pr-2">
                        {lastMessageText}
                      </p>
                      {/* Only shows a read receipt if the data allows it. No fake unread number. */}
                      {isRead && (
                        <Check className="text-[#00a884] h-5 w-5 ml-auto flex-shrink-0" />
                      )}
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>

        {/* 5. Bottom Profile (Real currentUser data) */}
        <div className="h-[60px] px-4 bg-[#202c33] border-t border-[#1f2e38] flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-10 w-10 rounded-full bg-[#2a3942] flex-shrink-0 flex items-center justify-center overflow-hidden">
              {currentUser?.avatar ? (
                <img src={currentUser.avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="h-5 w-5 text-[#e9edef]" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[#e9edef] text-[15px] font-normal truncate">
                {currentUser?.displayName || 'User'}
              </span>
              <span className="text-[#8696a0] text-[12px] truncate">
                {currentUser?.status || 'online'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-1 text-[#8696a0]">
            <Link to="/settings" className="p-2 hover:text-[#e9edef] transition-colors">
              <MoreVertical className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Right Chat Area */}
      <div className={`flex-1 flex flex-col min-w-0 bg-[#0b141a] h-full border-l border-[#1f2e38] ${conversationId ? 'flex w-full' : 'hidden md:flex'}`}>
        <Outlet />
      </div>
    </div>
  );
}