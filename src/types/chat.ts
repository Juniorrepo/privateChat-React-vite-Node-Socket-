export interface Message {
  id: number;
  text: string;
  username: string;
  timestamp: string;
  userId: string;
  isPrivate?: boolean;
  recipientId?: string;
}

export interface User {
  id: string;
  username: string;
  isOnline?: boolean;
}

export interface PrivateChat {
  id: string;
  participants: User[];
  messages: Message[];
  unreadCount: number;
  lastActivity: string;
}

export interface ChatState {
  activeTab: 'global' | string; // 'global' or private chat ID
  globalMessages: Message[];
  privateChats: Map<string, PrivateChat>;
  users: User[];
  typingUsers: string[];
}