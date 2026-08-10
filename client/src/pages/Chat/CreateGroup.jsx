// import { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { getFriends } from '@/features/friends/api/friends';
// import apiClient from '@/services/axios';
// import { Users, ArrowLeft, Loader2, Plus, Check } from 'lucide-react';
// import { useAuth } from '@/hooks/useAuth';

// export default function CreateGroupPage() {
//   const [friends, setFriends] = useState([]);
//   const [selectedIds, setSelectedIds] = useState([]);
//   const [groupName, setGroupName] = useState('');
//   const [loading, setLoading] = useState(true);
//   const [creating, setCreating] = useState(false);
//   const navigate = useNavigate();
//   const { user } = useAuth();

//   useEffect(() => {
//     getFriends()
//       .then(data => {
//         setFriends(data.friends || []);
//       })
//       .catch(err => console.error(err))
//       .finally(() => setLoading(false));
//   }, []);

//   const toggleSelect = (id) => {
//     setSelectedIds(prev =>
//       prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
//     );
//   };

//   const handleCreate = async (e) => {
//     e.preventDefault();
//     if (!groupName.trim() || selectedIds.length === 0) return;
//     setCreating(true);
//     try {
//       const res = await apiClient.post('/groups', {
//         groupName: groupName.trim(),
//         participantIds: selectedIds,
//       });
//       navigate(`/chat/group/${res.data._id}`);
//     } catch (err) {
//       console.error('Failed to create group', err);
//       setCreating(false);
//     }
//   };

//   return (
//     <div className="max-w-2xl mx-auto h-full flex flex-col p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
//       <div className="flex items-center gap-4 mb-6">
//         <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
//           <ArrowLeft className="h-5 w-5" />
//         </button>
//         <div>
//           <h1 className="text-2xl font-bold">Create New Group</h1>
//           <p className="text-sm text-muted">Select friends to start a group chat</p>
//         </div>
//       </div>

//       <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm flex-1 flex flex-col min-h-0">
//         <form onSubmit={handleCreate} className="space-y-6 flex-1 flex flex-col min-h-0">
//           <div>
//             <label className="block text-sm font-medium mb-2">Group Name</label>
//             <input
//               type="text"
//               required
//               value={groupName}
//               onChange={(e) => setGroupName(e.target.value)}
//               placeholder="e.g. Weekend Trip, Project Team"
//               className="w-full px-4 py-2 rounded-xl border border-border bg-white dark:bg-slate-950 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
//             />
//           </div>

//           <div className="flex-1 flex flex-col min-h-0">
//             <label className="block text-sm font-medium mb-2">
//               Select Participants ({selectedIds.length} selected)
//             </label>
//             <div className="flex-1 overflow-y-auto border border-border rounded-xl divide-y divide-border bg-slate-50/50 dark:bg-slate-900/50">
//               {loading ? (
//                 <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted" /></div>
//               ) : friends.length === 0 ? (
//                 <div className="p-8 text-center text-muted">You don't have any friends to add yet!</div>
//               ) : (
//                 friends.map(friend => {
//                   const isSelected = selectedIds.includes(friend.friend._id);
//                   return (
//                     <div
//                       key={friend._id}
//                       onClick={() => toggleSelect(friend.friend._id)}
//                       className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
//                         isSelected ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
//                       }`}
//                     >
//                       <div className="relative">
//                         <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center font-bold text-white shadow-inner">
//                           {friend.friend.displayName?.charAt(0).toUpperCase() || '?'}
//                         </div>
//                         {isSelected && (
//                           <div className="absolute -bottom-1 -right-1 bg-primary text-white p-0.5 rounded-full border-2 border-white dark:border-slate-900">
//                             <Check className="h-3 w-3" />
//                           </div>
//                         )}
//                       </div>
//                       <div className="flex-1">
//                         <p className="font-semibold">{friend.friend.displayName}</p>
//                         <p className="text-xs text-muted">{friend.friend.email}</p>
//                       </div>
//                     </div>
//                   );
//                 })
//               )}
//             </div>
//           </div>

//           <button
//             type="submit"
//             disabled={creating || !groupName.trim() || selectedIds.length === 0}
//             className="w-full flex justify-center items-center gap-2 bg-primary text-white py-3 rounded-xl font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-lg shadow-primary/20"
//           >
//             {creating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Users className="h-5 w-5" />}
//             Create Group Chat
//           </button>
//         </form>
//       </div>
//     </div>
//   );
// }



import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFriends } from '@/features/friends/api/friends';
import apiClient from '@/services/axios';
import { Users, ArrowLeft, Loader2, Check } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function CreateGroupPage() {
  const [friends, setFriends] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    getFriends()
      .then(data => {
        setFriends(data.friends || []);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!groupName.trim() || selectedIds.length === 0) return;
    setCreating(true);
    try {
      const res = await apiClient.post('/groups', {
        groupName: groupName.trim(),
        participantIds: selectedIds,
      });
      navigate(`/chat/group/${res.data._id}`);
    } catch (err) {
      console.error('Failed to create group', err);
      setCreating(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col p-4 sm:p-6 lg:p-8 bg-background text-text animate-in fade-in duration-300">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-surface2 rounded-full transition-colors text-muted hover:text-text">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold">Create New Group</h1>
          <p className="text-sm text-muted">Select friends to start a group chat</p>
        </div>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm flex-1 flex flex-col min-h-0">
        <form onSubmit={handleCreate} className="space-y-6 flex-1 flex flex-col min-h-0">
          <div>
            <label className="block text-sm font-medium mb-2">Group Name</label>
            <input
              type="text"
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g. Weekend Trip, Project Team"
              className="w-full px-4 py-2 rounded-xl border border-border bg-background text-text placeholder-muted focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
            />
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            <label className="block text-sm font-medium mb-2">
              Select Participants ({selectedIds.length} selected)
            </label>
            <div className="flex-1 overflow-y-auto border border-border rounded-xl divide-y divide-border bg-surface">
              {loading ? (
                <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted" /></div>
              ) : friends.length === 0 ? (
                <div className="p-8 text-center text-muted">You don't have any friends to add yet!</div>
              ) : (
                friends.map(friend => {
                  const isSelected = selectedIds.includes(friend.friend._id);
                  return (
                    <div
                      key={friend._id}
                      onClick={() => toggleSelect(friend.friend._id)}
                      className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-surface2'
                      }`}
                    >
                      <div className="relative">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center font-bold text-white shadow-inner">
                          {friend.friend.displayName?.charAt(0).toUpperCase() || '?'}
                        </div>
                        {isSelected && (
                          <div className="absolute -bottom-1 -right-1 bg-primary text-white p-0.5 rounded-full border-2 border-surface">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-text">{friend.friend.displayName}</p>
                        <p className="text-xs text-muted">{friend.friend.email}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating || !groupName.trim() || selectedIds.length === 0}
            className="w-full flex justify-center items-center gap-2 bg-primary text-white py-3 rounded-xl font-medium hover:bg-primaryHover disabled:opacity-50 transition-colors shadow-lg shadow-primary/20"
          >
            {creating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Users className="h-5 w-5" />}
            Create Group Chat
          </button>
        </form>
      </div>
    </div>
  );
}