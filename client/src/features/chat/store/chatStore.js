import { create } from 'zustand';

export const useChatStore = create((set) => ({
  // existing fields
  activeConversationId: null,
  messages: [],
  typingUsers: {},
  groupInfo: null,

  // thread state (NEW)
  openThreadId: null,               // ID of the root message whose thread is open
  setOpenThreadId: (threadId) => set({ openThreadId: threadId }),
  closeThread: () => set({ openThreadId: null }),

  // ... rest of existing methods unchanged
  setGroupInfo: (info) => set({ groupInfo: info }),
  clearGroupInfo: () => set({ groupInfo: null }),
  setActiveConversation: (id) => set({ activeConversationId: id, messages: [], openThreadId: null }), // close thread on conversation switch
  addMessage: (msg) =>
    set((state) => ({
      messages:
        state.activeConversationId === msg.conversation
          ? [...state.messages, msg]
          : state.messages,
    })),
  setMessages: (messages) => set({ messages }),
  setTyping: (userId, conversationId, isTyping) =>
    set((state) => {
      const typing = { ...state.typingUsers };
      if (isTyping) typing[userId] = conversationId;
      else delete typing[userId];
      return { typingUsers: typing };
    }),
}));