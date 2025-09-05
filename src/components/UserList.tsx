import React from 'react';
import { MessageCircle, Circle } from 'lucide-react';
import type { User } from '../types/chat';

interface UserListProps {
  users: User[];
  currentUserId: string;
  onStartPrivateChat: (user: User) => void;
}

export const UserList: React.FC<UserListProps> = ({
  users,
  currentUserId,
  onStartPrivateChat,
}) => {
  const otherUsers = users.filter(user => user.id !== currentUserId);

  return (
    <div className="w-64 bg-white border-l border-gray-200 flex-shrink-0">
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800">
          Online Users ({users.length})
        </h3>
      </div>
      
      <div className="overflow-y-auto max-h-full">
        {otherUsers.map((user) => (
          <div
            key={user.id}
            className="flex items-center justify-between p-3 hover:bg-gray-50 border-b border-gray-100 group"
          >
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-medium">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <Circle className="absolute -bottom-1 -right-1 w-3 h-3 text-green-500 fill-current" />
              </div>
              <span className="text-sm font-medium text-gray-700">
                {user.username}
              </span>
            </div>
            
            <button
              onClick={() => onStartPrivateChat(user)}
              className="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-all"
              title={`Start private chat with ${user.username}`}
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          </div>
        ))}
        
        {otherUsers.length === 0 && (
          <div className="p-4 text-center text-gray-500">
            No other users online
          </div>
        )}
      </div>
    </div>
  );
};