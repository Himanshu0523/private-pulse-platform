// import { useState, useMemo } from 'react';
// import { Link } from 'react-router-dom';
// import { useConversations } from '@/hooks/useConversations';
// import { useAuth } from '@/hooks/useAuth';
// import Spinner from '@/components/ui/Spinner';
// import {
//   MessageSquare,
//   Users,
//   Building,
//   Search,
//   Plus,
//   Hash,
//   Clock,
//   Pin,
//   ChevronRight
// } from 'lucide-react';

// export default function ChatHub() {
//   const { data: conversations = [], isLoading, isError } = useConversations();
//   const { user } = useAuth();
//   const currentUserId = user?.id || user?._id;
//   const [searchQuery, setSearchQuery] = useState('');

//   // Filter conversations based on search
//   const filteredConversations = useMemo(() => {
//     return conversations.filter(conv => {
//       let name = conv.groupName || '';
//       if (!name) {
//         const other = conv.participants?.find(p => p.user?._id?.toString() !== currentUserId);
//         name = other?.user?.displayName || other?.user?.email || 'Unknown';
//       }
//       return name.toLowerCase().includes(searchQuery.toLowerCase());
//     });
//   }, [conversations, searchQuery, currentUserId]);

//   const dmCount = conversations.filter(c => c.type !== 'group').length;
//   const groupCount = conversations.filter(c => c.type === 'group').length;

//   if (isLoading) return <Spinner />;
//   if (isError) return <div className="text-red-400 p-8 text-center bg-red-400/10 rounded-2xl mx-4 mt-4 border border-red-400/20">Failed to load conversations.</div>;

//   return (
//     <div className="max-w-6xl mx-auto h-full flex flex-col p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
//       {/* Header Section */}
//       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//         <div>
//           <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
//             Chat Hub
//           </h1>
//           <p className="text-muted mt-1 text-sm">
//             Connect, collaborate, and chat with your network.
//           </p>
//         </div>
        
//         <div className="flex items-center gap-3 w-full sm:w-auto">
//           <Link
//             to="/friends/list"
//             className="flex-1 sm:flex-none items-center justify-center gap-2 inline-flex bg-primary/10 text-primary hover:bg-primary/20 px-4 py-2.5 rounded-xl font-medium transition-colors text-sm"
//           >
//             <MessageSquare className="h-4 w-4" />
//             New Chat
//           </Link>
//           <Link
//             to="/chat/group/new"
//             className="flex-1 sm:flex-none items-center justify-center gap-2 inline-flex bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20 px-4 py-2.5 rounded-xl font-medium transition-all hover:scale-105 active:scale-95 text-sm"
//           >
//             <Users className="h-4 w-4" />
//             New Group
//           </Link>
//         </div>
//       </div>

//       {/* Quick Stats / Navigation Cards */}
//       <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//         <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900 border border-blue-100 dark:border-slate-700 p-5 rounded-2xl flex items-center justify-between group hover:shadow-md transition-all">
//           <div>
//             <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-1">Direct Messages</p>
//             <p className="text-2xl font-bold text-slate-900 dark:text-white">{dmCount}</p>
//           </div>
//           <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
//             <MessageSquare className="h-6 w-6" />
//           </div>
//         </div>
        
//         <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-slate-800 dark:to-slate-900 border border-emerald-100 dark:border-slate-700 p-5 rounded-2xl flex items-center justify-between group hover:shadow-md transition-all">
//           <div>
//             <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mb-1">Group Chats</p>
//             <p className="text-2xl font-bold text-slate-900 dark:text-white">{groupCount}</p>
//           </div>
//           <div className="h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
//             <Users className="h-6 w-6" />
//           </div>
//         </div>

//         <Link to="/w/new/create" className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-slate-800 dark:to-slate-900 border border-purple-100 dark:border-slate-700 p-5 rounded-2xl flex items-center justify-between group hover:shadow-md transition-all cursor-pointer">
//           <div>
//             <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 mb-1">Communities</p>
//             <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mt-1">Join Workspaces</p>
//           </div>
//           <div className="h-12 w-12 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
//             <Building className="h-6 w-6" />
//           </div>
//         </Link>
//       </div>

//       {/* Main Content Area */}
//       <div className="flex-1 bg-surface border border-border rounded-2xl shadow-sm flex flex-col overflow-hidden">
        
//         {/* Search and Filters */}
//         <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
//           <div className="relative w-full sm:w-96">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
//             <input
//               type="text"
//               placeholder="Search conversations..."
//               value={searchQuery}
//               onChange={(e) => setSearchQuery(e.target.value)}
//               className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-white dark:bg-slate-950 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm"
//             />
//           </div>
//           <div className="flex items-center gap-2 text-sm text-muted">
//             <Clock className="h-4 w-4" />
//             <span>Recent Activity</span>
//           </div>
//         </div>

//         {/* Conversation List */}
//         <div className="flex-1 overflow-y-auto p-2 space-y-1">
//           {filteredConversations.length === 0 ? (
//             <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
//               <div className="h-16 w-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
//                 <MessageSquare className="h-8 w-8 text-muted" />
//               </div>
//               <div>
//                 <h3 className="text-lg font-semibold">No conversations found</h3>
//                 <p className="text-muted mt-1 max-w-sm">
//                   {searchQuery ? "Try a different search term." : "You don't have any active chats right now. Start a new conversation to get going!"}
//                 </p>
//               </div>
//             </div>
//           ) : (
//             filteredConversations.map((conv) => {
//               let name = 'Unknown';
//               let avatarLetter = '?';
//               let isGroup = conv.type === 'group';

//               if (isGroup) {
//                 name = conv.groupName || 'Group';
//                 avatarLetter = name[0];
//               } else {
//                 const other = conv.participants?.find(
//                   (p) => p.user?._id?.toString() !== currentUserId
//                 );
//                 if (other?.user) {
//                   name = other.user.displayName || other.user.email || 'Unknown';
//                   avatarLetter = name[0];
//                 }
//               }

//               const lastMessageText = conv.lastMessage?.text || 'No messages yet';
//               const lastMessageTime = conv.lastMessage?.createdAt || conv.updatedAt;

//               return (
//                 <Link
//                   key={conv._id}
//                   to={isGroup ? `/chat/group/${conv._id}` : `/chat/${conv._id}`}
//                   className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group relative"
//                 >
//                   <div className="relative">
//                     <div className={`h-12 w-12 rounded-full flex items-center justify-center font-bold text-white shadow-inner ${
//                       isGroup 
//                         ? 'bg-gradient-to-br from-emerald-400 to-teal-500'
//                         : 'bg-gradient-to-br from-blue-400 to-indigo-500'
//                     }`}>
//                       {isGroup ? <Hash className="h-5 w-5 opacity-80" /> : avatarLetter.toUpperCase()}
//                     </div>
//                     {/* Optional Online Indicator could go here */}
//                   </div>
                  
//                   <div className="flex-1 min-w-0">
//                     <div className="flex justify-between items-center mb-0.5">
//                       <h4 className="font-semibold text-slate-900 dark:text-white truncate pr-4">
//                         {name}
//                       </h4>
//                       {lastMessageTime && (
//                         <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
//                           {new Date(lastMessageTime).toLocaleTimeString([], {
//                             hour: '2-digit',
//                             minute: '2-digit',
//                           })}
//                         </span>
//                       )}
//                     </div>
//                     <p className="text-sm text-slate-500 dark:text-slate-400 truncate pr-8 group-hover:text-slate-700 dark:group-hover:text-slate-300 transition-colors">
//                       {lastMessageText}
//                     </p>
//                   </div>
                  
//                   <div className="absolute right-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-muted">
//                     <ChevronRight className="h-5 w-5" />
//                   </div>
//                 </Link>
//               );
//             })
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }



// import { useState, useMemo } from 'react';
// import { Link, Outlet, useParams, useNavigate } from 'react-router-dom';
// import { useConversations } from '@/hooks/useConversations';
// import { useAuth } from '@/hooks/useAuth';
// import Spinner from '@/components/ui/Spinner';
// import {
//   Search,
//   Menu,
//   Settings,
//   Check,
//   Hash,
//   Users
// } from 'lucide-react';

// export default function ChatHub() {
//   const { data: conversations = [], isLoading, isError } = useConversations();
//   const { user: currentUser } = useAuth();
//   const { conversationId } = useParams();
//   const navigate = useNavigate();
//   const [searchQuery, setSearchQuery] = useState('');

//   // Filter real conversations based on search
//   const filteredConversations = useMemo(() => {
//     return conversations.filter(conv => {
//       let name = conv.groupName || '';
//       if (!name && conv.type === 'direct') {
//         const other = conv.participants?.find(p => p.user?._id?.toString() !== currentUser?.id);
//         name = other?.user?.displayName || other?.user?.email || 'Unknown';
//       }
//       return name.toLowerCase().includes(searchQuery.toLowerCase());
//     });
//   }, [conversations, searchQuery, currentUser]);

//   // Group conversations by real 'workspace' ID (if populated) or fallback to 'direct'
//   const groupedConversations = useMemo(() => {
//     const groups = {};
    
//     filteredConversations.forEach(conv => {
//       // Use workspace ID if available, otherwise use 'default' (Direct & Groups)
//       const workspaceId = conv.workspace?._id || conv.workspace || 'default';
      
//       if (!groups[workspaceId]) {
//         // If real workspace has a name, use it. Otherwise, label it "Team" or "Direct & Groups"
//         let label = 'Direct & Groups';
//         if (conv.workspace?.name) {
//           label = conv.workspace.name;
//         } else if (conv.workspace) {
//           label = 'Team'; // Workspace exists but name not populated
//         }
//         groups[workspaceId] = { label, items: [] };
//       }
//       groups[workspaceId].items.push(conv);
//     });
    
//     return groups;
//   }, [filteredConversations]);

//   if (isLoading) return <Spinner />;
//   if (isError) return <div className="text-red-400 p-8 text-center">Failed to load conversations.</div>;

//   return (
//     <div className="flex h-screen w-full bg-background overflow-hidden text-text">
      
//       {/* Left Sidebar */}
//       <div className="w-[340px] flex-shrink-0 flex flex-col border-r border-border bg-surface h-full">
        
//         {/* Sidebar Search & Menu */}
//         <div className="p-4 flex items-center gap-3 border-b border-border">
//           <div className="relative flex-1">
//             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
//             <input
//               type="text"
//               placeholder="Search conversations..."
//               value={searchQuery}
//               onChange={(e) => setSearchQuery(e.target.value)}
//               className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm"
//             />
//           </div>
//           <button 
//             onClick={() => navigate('/settings')} // Replace with your actual drawer/hook
//             className="p-2 rounded-full hover:bg-surface2 text-muted hover:text-text transition-colors"
//           >
//             <Menu className="h-5 w-5" />
//           </button>
//         </div>

//         {/* Real Conversation List Grouped by Workspace */}
//         <div className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
//           {Object.entries(groupedConversations).map(([groupId, group]) => (
//             <div key={groupId} className="flex flex-col">
//               {/* Dynamic "Teams" / "Direct & Groups" Header */}
//               <div className="px-3 py-2 text-xs font-semibold text-muted uppercase tracking-wider">
//                 {group.label}
//               </div>
              
//               {group.items.map((conv) => {
//                 let name = 'Unknown';
//                 let avatarLetter = '?';
//                 let avatarUrl = null;
//                 const isGroup = conv.type === 'group';

//                 if (isGroup) {
//                   name = conv.groupName || 'Group';
//                   avatarLetter = name[0];
//                   avatarUrl = conv.groupAvatar;
//                 } else {
//                   const other = conv.participants?.find(
//                     (p) => p.user?._id?.toString() !== currentUser?.id
//                   );
//                   if (other?.user) {
//                     name = other.user.displayName || other.user.email || 'Unknown';
//                     avatarLetter = name[0];
//                     avatarUrl = other.user.avatar;
//                   }
//                 }

//                 // Calculate real read status using participant.lastSeen vs lastMessage.createdAt
//                 const otherParticipant = conv.participants?.find(
//                   (p) => p.user?._id?.toString() !== currentUser?.id
//                 );
//                 const isRead = otherParticipant?.lastSeen && conv.lastMessage?.createdAt
//                   ? new Date(otherParticipant.lastSeen) >= new Date(conv.lastMessage.createdAt)
//                   : false;

//                 const shortTag = `#${conv._id.slice(-4).toUpperCase()}`;
//                 const isActive = conv._id === conversationId;

//                 return (
//                   <Link
//                     key={conv._id}
//                     to={isGroup ? `/chat/group/${conv._id}` : `/chat/${conv._id}`}
//                     className={`flex items-center justify-between p-3 rounded-xl transition-colors group ${
//                       isActive 
//                         ? 'bg-primary/10 border border-primary/20' 
//                         : 'hover:bg-surface2'
//                     }`}
//                   >
//                     <div className="flex items-center gap-3 min-w-0 flex-1">
//                       <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-white shadow-inner flex-shrink-0 ${
//                         isGroup 
//                           ? 'bg-gradient-to-br from-emerald-400 to-teal-500'
//                           : 'bg-gradient-to-br from-blue-400 to-indigo-500'
//                       }`}>
//                         {avatarUrl ? (
//                           <img src={avatarUrl} alt={name} className="w-full h-full rounded-full object-cover" />
//                         ) : isGroup ? (
//                           <Hash className="h-5 w-5 opacity-80" />
//                         ) : (
//                           avatarLetter.toUpperCase()
//                         )}
//                       </div>
//                       <div className="min-w-0 flex flex-col">
//                         <div className="flex items-center gap-1.5">
//                           <h4 className={`font-semibold truncate ${isActive ? 'text-primary' : 'text-text'}`}>
//                             {name}
//                           </h4>
//                           <span className="text-xs text-muted truncate whitespace-nowrap">
//                             {shortTag}
//                           </span>
//                         </div>
//                         <p className="text-xs text-muted truncate max-w-[180px]">
//                           {conv.lastMessage?.text || 'No messages yet'}
//                         </p>
//                       </div>
//                     </div>
                    
//                     {/* Real Green Checkmark based on participant.lastSeen */}
//                     <div className="flex-shrink-0">
//                       {isRead ? (
//                         <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-sm">
//                           <Check className="h-3 w-3 font-bold" />
//                         </div>
//                       ) : (
//                         <div className="w-5 h-5 rounded-full border border-border bg-transparent" />
//                       )}
//                     </div>
//                   </Link>
//                 );
//               })}
//             </div>
//           ))}
//         </div>

//         {/* Bottom User Profile Section - Strictly Real User Data */}
//         <div className="p-4 border-t border-border bg-surface2 flex items-center justify-between">
//           <div className="flex items-center gap-3">
//             <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold shadow-sm">
//               {currentUser?.avatar ? (
//                 <img src={currentUser.avatar} alt="" className="w-full h-full rounded-full object-cover" />
//               ) : (
//                 (currentUser?.displayName ? currentUser.displayName[0] : (currentUser?.email ? currentUser.email[0] : 'U'))
//               )}
//             </div>
//             <div className="flex flex-col">
//               <span className="font-semibold text-sm text-text">
//                 {currentUser?.displayName || 'User'}
//               </span>
//               <span className="text-xs text-muted truncate max-w-[140px]">
//                 {currentUser?.status || 'offline'}
//               </span>
//             </div>
//           </div>
//           <Link to="/settings" className="p-2 rounded-full hover:bg-border transition-colors text-muted hover:text-text">
//             <Settings className="h-5 w-5" />
//           </Link>
//         </div>
//       </div>

//       {/* Right Main Content Area */}
//       <div className="flex-1 flex flex-col min-w-0 bg-background h-full">
//         <Outlet />
//       </div>
//     </div>
//   );
// }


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
      <div className="w-[400px] flex-shrink-0 flex flex-col border-r border-[#1f2e38] bg-[#111b21] h-full">
        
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
      <div className="flex-1 flex flex-col min-w-0 bg-[#0b141a] h-full border-l border-[#1f2e38]">
        <Outlet />
      </div>
    </div>
  );
}