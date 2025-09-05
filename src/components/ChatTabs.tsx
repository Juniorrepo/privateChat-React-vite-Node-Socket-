import React from 'react';
import { X, MessageCircle, Users } from 'lucide-react';
import type { PrivateChat } from '../types/chat';

interface ChatTabsProps {
  activeTab: string;
  privateChats: Map<string, PrivateChat>;
  currentUserId: string;
  onTabChange: (tabId: string) => void;
  onClosePrivateChat: (chatId: string) => void;
}

export const ChatTabs: React.FC<ChatTabsProps> = ({
  activeTab,
  privateChats,
  currentUserId,
  onTabChange,
  onClosePrivateChat,
}) => {
  return (
    <div className="flex border-b border-gray-200 bg-white px-4">
      {/* Global Chat Tab */}
      <button
        onClick={() => onTabChange('global')}
        className={`flex items-center px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
          activeTab === 'global'
            ? 'border-blue-500 text-blue-600'
            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
        }`}
      >
        <Users className="w-4 h-4 mr-2" />
        Global Chat
      </button>

      {/* Private Chat Tabs */}
      {Array.from(privateChats.entries()).map(([chatId, chat]) => {
        const otherParticipant = chat.participants.find(p => p.id !== currentUserId);
        const hasUnread = chat.unreadCount > 0;

        return (
          <div key={chatId} className="flex items-center">
            <button
              onClick={() => onTabChange(chatId)}
              className={`flex items-center px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === chatId
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              <span>{otherParticipant?.username || 'Unknown'}</span>
              {hasUnread && (
                <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                  {chat.unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClosePrivateChat(chatId);
              }}
              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};