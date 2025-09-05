import React from 'react';
import { MessageCircle, Users } from 'lucide-react';
import type { User } from '../types/chat';

interface ChatHeaderProps {
  users: User[];
  currentUsername: string;
  activeTab: string;
  privateChatParticipant?: User;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  users,
  currentUsername,
  activeTab,
  privateChatParticipant,
}) => {
  const isGlobalChat = activeTab === 'global';

  return (
    <div className="bg-white border-b border-gray-200 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {isGlobalChat ? (
            <>
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-2 rounded-lg">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Global Chat</h1>
                <p className="text-sm text-gray-500">
                  Welcome, {currentUsername}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-gradient-to-r from-green-500 to-blue-500 p-2 rounded-lg">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">
                  {privateChatParticipant?.username || 'Private Chat'}
                </h1>
                <p className="text-sm text-gray-500">
                  Private conversation
                </p>
              </div>
            </>
          )}
        </div>

        {isGlobalChat && (
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>{users.length} online</span>
          </div>
        )}
      </div>
    </div>
  );
};