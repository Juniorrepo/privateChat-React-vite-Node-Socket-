import React, { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { ChatHeader } from './ChatHeader';
import { ChatTabs } from './ChatTabs';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { UserList } from './UserList';
import type { Message, User, PrivateChat } from '../types/chat';

interface ChatRoomProps {
  socket: Socket;
  username: string;
}

export const ChatRoom: React.FC<ChatRoomProps> = ({ socket, username }) => {
  const [globalMessages, setGlobalMessages] = useState<Message[]>([]);
  const [privateChats, setPrivateChats] = useState<Map<string, PrivateChat>>(new Map());
  const [users, setUsers] = useState<User[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<string>('global');

  useEffect(() => {
    socket.emit('join', username);

    // Global chat events
    socket.on('message_history', (messageHistory: Message[]) => {
      setGlobalMessages(messageHistory);
    });

    socket.on('receive_message', (message: Message) => {
      setGlobalMessages((prev) => [...prev, message]);
    });

    // Private chat events
    socket.on('private_message', (data: { message: Message; chatId: string }) => {
      setPrivateChats((prev) => {
        const newChats = new Map(prev);
        const existingChat = newChats.get(data.chatId);
        
        if (existingChat) {
          const updatedChat = {
            ...existingChat,
            messages: [...existingChat.messages, data.message],
            unreadCount: activeTab !== data.chatId ? existingChat.unreadCount + 1 : 0,
            lastActivity: data.message.timestamp,
          };
          newChats.set(data.chatId, updatedChat);
        }
        
        return newChats;
      });
    });

    socket.on('private_chat_created', (chatData: PrivateChat) => {
      setPrivateChats((prev) => {
        const newChats = new Map(prev);
        newChats.set(chatData.id, chatData);
        return newChats;
      });
    });

    // User events
    socket.on('user_joined', (joinedUsername: string) => {
      setGlobalMessages((prev) => [...prev, {
        id: Date.now(),
        text: `${joinedUsername} joined the chat`,
        username: 'System',
        timestamp: new Date().toISOString(),
        userId: 'system'
      }]);
    });

    socket.on('user_left', (leftUsername: string) => {
      setGlobalMessages((prev) => [...prev, {
        id: Date.now(),
        text: `${leftUsername} left the chat`,
        username: 'System',
        timestamp: new Date().toISOString(),
        userId: 'system'
      }]);
    });

    socket.on('user_list', (userList: User[]) => {
      setUsers(userList);
    });

    // Typing events
    socket.on('user_typing', (typingUsername: string) => {
      setTypingUsers((prev) => {
        if (!prev.includes(typingUsername)) {
          return [...prev, typingUsername];
        }
        return prev;
      });
    });

    socket.on('user_stop_typing', (typingUsername: string) => {
      setTypingUsers((prev) => prev.filter((user) => user !== typingUsername));
    });

    return () => {
      socket.off('message_history');
      socket.off('receive_message');
      socket.off('private_message');
      socket.off('private_chat_created');
      socket.off('user_joined');
      socket.off('user_left');
      socket.off('user_list');
      socket.off('user_typing');
      socket.off('user_stop_typing');
    };
  }, [socket, username, activeTab]);

  // Mark messages as read when tab becomes active
  useEffect(() => {
    if (activeTab !== 'global') {
      setPrivateChats((prev) => {
        const newChats = new Map(prev);
        const chat = newChats.get(activeTab);
        if (chat) {
          newChats.set(activeTab, { ...chat, unreadCount: 0 });
        }
        return newChats;
      });
    }
  }, [activeTab]);

  const handleSendMessage = (text: string) => {
    if (activeTab === 'global') {
      socket.emit('send_message', { text });
    } else {
      socket.emit('send_private_message', { text, chatId: activeTab });
    }
  };

  const handleTyping = () => {
    if (activeTab === 'global') {
      socket.emit('typing_start');
    } else {
      socket.emit('private_typing_start', { chatId: activeTab });
    }
  };

  const handleStopTyping = () => {
    if (activeTab === 'global') {
      socket.emit('typing_stop');
    } else {
      socket.emit('private_typing_stop', { chatId: activeTab });
    }
  };

  const handleStartPrivateChat = (user: User) => {
    const chatId = [socket.id, user.id].sort().join('-');
    
    // Check if chat already exists
    if (privateChats.has(chatId)) {
      setActiveTab(chatId);
      return;
    }

    // Create new private chat
    socket.emit('create_private_chat', { targetUserId: user.id });
    setActiveTab(chatId);
  };

  const handleClosePrivateChat = (chatId: string) => {
    setPrivateChats((prev) => {
      const newChats = new Map(prev);
      newChats.delete(chatId);
      return newChats;
    });
    
    if (activeTab === chatId) {
      setActiveTab('global');
    }
  };

  const getCurrentMessages = () => {
    if (activeTab === 'global') {
      return globalMessages;
    }
    const privateChat = privateChats.get(activeTab);
    return privateChat?.messages || [];
  };

  const getCurrentPrivateChatParticipant = () => {
    if (activeTab === 'global') return undefined;
    const privateChat = privateChats.get(activeTab);
    return privateChat?.participants.find(p => p.id !== socket.id);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ChatHeader 
        users={users} 
        currentUsername={username}
        activeTab={activeTab}
        privateChatParticipant={getCurrentPrivateChatParticipant()}
      />
      
      <ChatTabs
        activeTab={activeTab}
        privateChats={privateChats}
        currentUserId={socket.id || ''}
        onTabChange={setActiveTab}
        onClosePrivateChat={handleClosePrivateChat}
      />
      
      <div className="flex-1 flex">
        <div className="flex-1 flex flex-col">
          <MessageList 
            messages={getCurrentMessages()} 
            currentUserId={socket.id || ''} 
            typingUsers={typingUsers}
            isPrivateChat={activeTab !== 'global'}
          />
          <MessageInput
            onSendMessage={handleSendMessage}
            onTyping={handleTyping}
            onStopTyping={handleStopTyping}
            placeholder={
              activeTab === 'global' 
                ? "Type a message..." 
                : `Message ${getCurrentPrivateChatParticipant()?.username || ''}...`
            }
          />
        </div>
        
        <UserList 
          users={users} 
          currentUserId={socket.id || ''} 
          onStartPrivateChat={handleStartPrivateChat}
        />
      </div>
    </div>
  );
};