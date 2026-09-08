import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link, Outlet, useParams, useNavigate } from 'react-router-dom';
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/hooks/useAuth';
import { useEncryption } from '@/hooks/useEncryption';
import Spinner from '@/components/ui/Spinner';
import {
  Search,
  MoreVertical,
  Plus,
  Check,
  Hash,
  Users,
  User,
  UserPlus,
  Settings,
  CheckCheck,
  ShieldCheck
} from 'lucide-react';

import CreateGroupModal from '@/features/chat/components/CreateGroupModal';
import BlindSearch from '@/features/chat/components/BlindSearch';

export default function ChatHub() {
  const { data: conversations = [], isLoading, isError } = useConversations();
  const { user: currentUser } = useAuth();
  const { privateKey: userPrivateKey } = useEncryption();
  const { conversationId, workspaceId } = useParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unread' | 'group'
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBlindSearchOpen, setIsBlindSearchOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  // Ctrl+K → open blind search modal
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsBlindSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const closeBlindSearch = useCallback(() => setIsBlindSearchOpen(false), []);

  // Helper to check if conversation is unread for current user
  const isUnreadConv = (conv) => {
    const myParticipant = conv.participants?.find(
      p => (p.user?._id?.toString() || p.user?.toString()) === currentUser?.id
    );
    if (!conv.lastMessage || !conv.lastMessage.createdAt) return false;
    if (!myParticipant?.lastSeen) return true;
    return new Date(myParticipant.lastSeen) < new Date(conv.lastMessage.createdAt);
  };

  // Base list filtered by search query
  const searchFilteredConversations = useMemo(() => {
    return conversations.filter(conv => {
      let name = conv.groupName || '';
      if (!name && conv.type === 'direct') {
        const other = conv.participants?.find(
          p => (p.user?._id?.toString() || p.user?.toString()) !== currentUser?.id
        );
        name = other?.user?.displayName || other?.user?.email || 'Unknown';
      }
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [conversations, searchQuery, currentUser]);

  // Real computed counts for pills based on current search query
  const counts = useMemo(() => {
    return {
      all: searchFilteredConversations.length,
      unread: searchFilteredConversations.filter(isUnreadConv).length,
      group: searchFilteredConversations.filter(c => c.type === 'group').length,
      favorites: searchFilteredConversations.filter(c => c.favoritedBy?.includes(currentUser?.id)).length
    };
  }, [searchFilteredConversations, currentUser]);

  // Final filtered list applying the active filter pill
  const filteredConversations = useMemo(() => {
    return searchFilteredConversations.filter(conv => {
      if (activeFilter === 'unread') {
        return isUnreadConv(conv);
      }
      if (activeFilter === 'group') {
        return conv.type === 'group';
      }
      if (activeFilter === 'favorites') {
        return conv.favoritedBy?.includes(currentUser?.id);
      }
      return true; // 'all'
    });
  }, [searchFilteredConversations, activeFilter, currentUser]);

  if (isLoading) return <Spinner />;
  if (isError) return <div className="text-red-400 p-8 text-center bg-red-400/10 m-4 rounded-xl">Failed to load conversations.</div>;

  return (
    <div className="flex h-full w-full flex-1 min-h-0 bg-slate-50 dark:bg-[#0b141a] overflow-hidden text-slate-900 dark:text-[#e9edef]">
      
      {/* Left Sidebar */}
      <div className={`w-full md:w-[400px] flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-[#1f2e38] bg-white dark:bg-[#111b21] h-full ${conversationId ? 'hidden md:flex' : 'flex'}`}>
        
        {/* 1. Header with working 3-dot dropdown menu + Blind Search trigger */}
        <div className="flex justify-between items-center px-4 py-3 h-[60px] shrink-0 relative border-b border-slate-100 dark:border-transparent">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-[#e9edef]">Chats</h1>
          <div className="flex items-center gap-2 text-slate-500 dark:text-[#8696a0] relative" ref={menuRef}>
            {/* Ctrl+K — Blind Search shortcut button */}
            <button
              onClick={() => setIsBlindSearchOpen(true)}
              title="Global Search (Ctrl+K)"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-600 dark:text-[#8696a0] hover:bg-slate-100 dark:hover:bg-[#202c33] hover:text-slate-900 dark:hover:text-[#e9edef] transition-colors border border-slate-200 dark:border-[#2a3942] hover:border-slate-300 dark:hover:border-[#3b5361]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-[#00a884]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:flex items-center gap-0.5 text-[10px] font-mono opacity-60">
                <span>⌃</span><span>K</span>
              </kbd>
            </button>
            <button
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className={`p-2 rounded-full hover:bg-slate-100 dark:hover:bg-[#202c33] transition-colors ${
                isMenuOpen ? 'text-slate-900 dark:text-[#e9edef] bg-slate-100 dark:bg-[#202c33]' : 'hover:text-slate-900 dark:hover:text-[#e9edef]'
              }`}
              title="Menu"
            >
              <MoreVertical className="h-5 w-5" />
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div className="absolute right-0 top-11 w-56 bg-white dark:bg-[#233138] rounded-xl shadow-xl py-2 z-50 border border-slate-200 dark:border-[#1f2e38] animate-in fade-in zoom-in-95 duration-100">
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsCreateGroupOpen(true);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-[#e9edef] hover:bg-slate-100 dark:hover:bg-[#182229] transition-colors flex items-center gap-3"
                >
                  <Users className="h-4 w-4 text-emerald-600 dark:text-[#00a884]" />
                  <span>New group</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate('/friends');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-[#e9edef] hover:bg-slate-100 dark:hover:bg-[#182229] transition-colors flex items-center gap-3"
                >
                  <UserPlus className="h-4 w-4 text-slate-500 dark:text-[#8696a0]" />
                  <span>Find friends / Start chat</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setActiveFilter('unread');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-[#e9edef] hover:bg-slate-100 dark:hover:bg-[#182229] transition-colors flex items-center gap-3"
                >
                  <CheckCheck className="h-4 w-4 text-slate-500 dark:text-[#8696a0]" />
                  <span>Filter unread ({counts.unread})</span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-[#1f2e38]" />

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-[#e9edef] hover:bg-slate-100 dark:hover:bg-[#182229] transition-colors flex items-center gap-3"
                >
                  <Settings className="h-4 w-4 text-slate-500 dark:text-[#8696a0]" />
                  <span>Settings</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2. Search */}
        <div className="px-4 pb-3 shrink-0">
          <div className="flex items-center bg-slate-100 dark:bg-[#202c33] rounded-full px-4 py-2.5 gap-3 border border-slate-200/60 dark:border-transparent">
            <Search className="h-5 w-5 text-slate-400 dark:text-[#8696a0]" />
            <input
              type="text"
              placeholder="Search or start a new chat"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-slate-900 dark:text-[#e9edef] placeholder-slate-400 dark:placeholder-[#8696a0] outline-none text-sm font-normal"
            />
          </div>
        </div>

        {/* 3. Filter Pills */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap flex items-center gap-1.5 border transition-colors ${
              activeFilter === 'all'
                ? 'bg-emerald-500/15 dark:bg-[#00a884]/20 text-emerald-600 dark:text-[#00a884] border-emerald-500 dark:border-[#00a884]'
                : 'bg-transparent text-slate-600 dark:text-[#8696a0] border-slate-200 dark:border-[#2a3942] hover:bg-slate-100 dark:hover:bg-[#2a3942] hover:text-slate-900 dark:hover:text-[#e9edef]'
            }`}
          >
            All <span className={`text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full ${
              activeFilter === 'all' ? 'bg-emerald-500 dark:bg-[#00a884] text-white dark:text-[#111b21]' : 'bg-slate-200 dark:bg-[#2a3942] text-slate-700 dark:text-[#e9edef]'
            }`}>{counts.all}</span>
          </button>

          <button
            onClick={() => setActiveFilter('unread')}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap flex items-center gap-1.5 border transition-colors ${
              activeFilter === 'unread'
                ? 'bg-emerald-500/15 dark:bg-[#00a884]/20 text-emerald-600 dark:text-[#00a884] border-emerald-500 dark:border-[#00a884]'
                : 'bg-transparent text-slate-600 dark:text-[#8696a0] border-slate-200 dark:border-[#2a3942] hover:bg-slate-100 dark:hover:bg-[#2a3942] hover:text-slate-900 dark:hover:text-[#e9edef]'
            }`}
          >
            Unread <span className={`text-xs ml-1 font-semibold ${
              activeFilter === 'unread' ? 'text-emerald-600 dark:text-[#00a884]' : 'text-slate-500 dark:text-[#8696a0]'
            }`}>{counts.unread}</span>
          </button>

          <button
            onClick={() => setActiveFilter('group')}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap flex items-center gap-1.5 border transition-colors ${
              activeFilter === 'group'
                ? 'bg-emerald-500/15 dark:bg-[#00a884]/20 text-emerald-600 dark:text-[#00a884] border-emerald-500 dark:border-[#00a884]'
                : 'bg-transparent text-slate-600 dark:text-[#8696a0] border-slate-200 dark:border-[#2a3942] hover:bg-slate-100 dark:hover:bg-[#2a3942] hover:text-slate-900 dark:hover:text-[#e9edef]'
            }`}
          >
            Groups <span className={`text-xs ml-1 font-semibold ${
              activeFilter === 'group' ? 'text-emerald-600 dark:text-[#00a884]' : 'text-slate-500 dark:text-[#8696a0]'
            }`}>{counts.group}</span>
          </button>

          <button
            onClick={() => setActiveFilter('favorites')}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap flex items-center gap-1.5 border transition-colors ${
              activeFilter === 'favorites'
                ? 'bg-emerald-500/15 dark:bg-[#00a884]/20 text-emerald-600 dark:text-[#00a884] border-emerald-500 dark:border-[#00a884]'
                : 'bg-transparent text-slate-600 dark:text-[#8696a0] border-slate-200 dark:border-[#2a3942] hover:bg-slate-100 dark:hover:bg-[#2a3942] hover:text-slate-900 dark:hover:text-[#e9edef]'
            }`}
          >
            Favorites <span className={`text-xs ml-1 font-semibold ${
              activeFilter === 'favorites' ? 'text-emerald-600 dark:text-[#00a884]' : 'text-slate-500 dark:text-[#8696a0]'
            }`}>{counts.favorites}</span>
          </button>

          <button
            onClick={() => setIsCreateGroupOpen(true)}
            title="Create New Group"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#2a3942] text-slate-700 dark:text-[#e9edef] flex items-center justify-center hover:bg-slate-200 dark:hover:bg-[#3b5361] transition-colors shrink-0 ml-auto"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* 4. Flat Chat List */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-[#8696a0] space-y-2">
              <div className="bg-slate-100 dark:bg-[#2a3942] p-4 rounded-full">
                <Users className="h-8 w-8 text-slate-500 dark:text-[#8696a0]" />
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
                  <Hash className="h-5 w-5 text-slate-600 dark:text-[#e9edef] opacity-80" />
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
                    <span className="text-slate-700 dark:text-[#e9edef] text-sm font-medium">{name[0].toUpperCase()}</span>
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
                  className={`flex items-center gap-4 px-4 py-3 transition-colors cursor-pointer border-b border-slate-100 dark:border-[#1f2e38] ${
                    isActive ? 'bg-slate-100 dark:bg-[#2a3942]' : 'hover:bg-slate-50 dark:hover:bg-[#202c33]'
                  }`}
                >
                  {/* Avatar */}
                  <div className="h-12 w-12 rounded-full bg-slate-200 dark:bg-[#2a3942] flex items-center justify-center overflow-hidden flex-shrink-0">
                    {avatarContent}
                  </div>
                  
                  {/* Name & Message Area */}
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex justify-between items-center mb-0.5">
                      <h4 className="text-[17px] truncate text-slate-900 dark:text-[#e9edef] font-medium">
                        {name}
                      </h4>
                      <span className="text-slate-500 dark:text-[#8696a0] text-[12px] flex-shrink-0 ml-2">
                        {formattedTime}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <p className="text-slate-500 dark:text-[#8696a0] text-[14px] truncate pr-2">
                        {lastMessageText}
                      </p>
                      {/* Only shows a read receipt if the data allows it. No fake unread number. */}
                      {isRead && (
                        <Check className="text-emerald-600 dark:text-[#00a884] h-5 w-5 ml-auto flex-shrink-0" />
                      )}
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>

        {/* 5. Bottom Profile (Real currentUser data) */}
        <div className="h-[60px] px-4 bg-slate-100/70 dark:bg-[#202c33] border-t border-slate-200 dark:border-[#1f2e38] flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-[#2a3942] flex-shrink-0 flex items-center justify-center overflow-hidden">
              {currentUser?.avatar ? (
                <img src={currentUser.avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="h-5 w-5 text-slate-600 dark:text-[#e9edef]" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-slate-900 dark:text-[#e9edef] text-[15px] font-normal truncate">
                {currentUser?.displayName || 'User'}
              </span>
              <span className="text-slate-500 dark:text-[#8696a0] text-[12px] truncate">
                {currentUser?.status || 'online'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-1 text-slate-500 dark:text-[#8696a0]">
            <Link to="/settings" className="p-2 hover:text-slate-900 dark:hover:text-[#e9edef] transition-colors">
              <MoreVertical className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Right Chat Area */}
      <div className={`flex-1 flex flex-col min-w-0 bg-slate-100/50 dark:bg-[#0b141a] h-full border-l border-slate-200 dark:border-[#1f2e38] ${conversationId ? 'flex w-full' : 'hidden md:flex'}`}>
        <Outlet />
      </div>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
      />

      {/* Zero-Knowledge Blind Search Modal (Ctrl+K) */}
      {isBlindSearchOpen && (
        <BlindSearch
          workspaceId={workspaceId || null}
          userPrivateKey={userPrivateKey}
          onClose={closeBlindSearch}
        />
      )}
    </div>
  );
}