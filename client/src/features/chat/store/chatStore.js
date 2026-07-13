import {create} from 'zustand';

export const useChatStore = create (set => ({
  activeConversationId: null,
  messages: [],
  typingUsers: {},
  groupInfo: null, // conversation object with isGroup true
  
  setGroupInfo: info => set ({groupInfo: info}),

  clearGroupInfo: () => set ({groupInfo: null}),

  setActiveConversation: id => set ({activeConversationId: id, messages: []}),

  addMessage: msg =>
    set (state => ({
      messages: state.activeConversationId === msg.conversation
        ? [...state.messages, msg]
        : state.messages,
    })),

  setMessages: messages => set ({messages}),

  setTyping: (userId, conversationId, isTyping) =>
    set (state => {
      const typing = {...state.typingUsers};
      if (isTyping) typing[userId] = conversationId;
      else delete typing[userId];
      return {typingUsers: typing};
    }),
}));
