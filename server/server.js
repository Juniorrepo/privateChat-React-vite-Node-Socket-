import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
const server = createServer(app);

app.use(cors({
  origin: "http://localhost:5173",
  methods: ["GET", "POST"]
}));

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

let users = new Map();
let globalMessages = [];
let privateChats = new Map(); // Store private chat data

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (username) => {
    users.set(socket.id, { username, id: socket.id });
    
    // Send current global messages to new user
    socket.emit('message_history', globalMessages);
    
    // Broadcast user joined
    socket.broadcast.emit('user_joined', username);
    
    // Send updated user list
    io.emit('user_list', Array.from(users.values()));
    
    console.log(`${username} joined the chat`);
  });

  // Global chat messages
  socket.on('send_message', (messageData) => {
    const user = users.get(socket.id);
    if (user) {
      const message = {
        id: Date.now(),
        text: messageData.text,
        username: user.username,
        timestamp: new Date().toISOString(),
        userId: socket.id,
        isPrivate: false
      };
      
      globalMessages.push(message);
      
      // Keep only last 100 global messages
      if (globalMessages.length > 100) {
        globalMessages = globalMessages.slice(-100);
      }
      
      io.emit('receive_message', message);
    }
  });

  // Create private chat
  socket.on('create_private_chat', (data) => {
    const { targetUserId } = data;
    const currentUser = users.get(socket.id);
    const targetUser = users.get(targetUserId);
    
    if (currentUser && targetUser) {
      const chatId = [socket.id, targetUserId].sort().join('-');
      
      // Check if chat already exists
      if (!privateChats.has(chatId)) {
        const newChat = {
          id: chatId,
          participants: [
            { id: socket.id, username: currentUser.username },
            { id: targetUserId, username: targetUser.username }
          ],
          messages: [],
          unreadCount: 0,
          lastActivity: new Date().toISOString()
        };
        
        privateChats.set(chatId, newChat);
        
        // Send chat creation to both participants
        socket.emit('private_chat_created', newChat);
        socket.to(targetUserId).emit('private_chat_created', newChat);
      }
    }
  });

  // Private messages
  socket.on('send_private_message', (data) => {
    const { text, chatId } = data;
    const user = users.get(socket.id);
    const chat = privateChats.get(chatId);
    
    if (user && chat) {
      const message = {
        id: Date.now(),
        text: text,
        username: user.username,
        timestamp: new Date().toISOString(),
        userId: socket.id,
        isPrivate: true,
        recipientId: chat.participants.find(p => p.id !== socket.id)?.id
      };
      
      // Add message to chat
      chat.messages.push(message);
      chat.lastActivity = message.timestamp;
      
      // Keep only last 50 messages per private chat
      if (chat.messages.length > 50) {
        chat.messages = chat.messages.slice(-50);
      }
      
      // Send to both participants
      chat.participants.forEach(participant => {
        io.to(participant.id).emit('private_message', { message, chatId });
      });
    }
  });

  // Global typing indicators
  socket.on('typing_start', () => {
    const user = users.get(socket.id);
    if (user) {
      socket.broadcast.emit('user_typing', user.username);
    }
  });

  socket.on('typing_stop', () => {
    const user = users.get(socket.id);
    if (user) {
      socket.broadcast.emit('user_stop_typing', user.username);
    }
  });

  // Private typing indicators
  socket.on('private_typing_start', (data) => {
    const { chatId } = data;
    const user = users.get(socket.id);
    const chat = privateChats.get(chatId);
    
    if (user && chat) {
      const otherParticipant = chat.participants.find(p => p.id !== socket.id);
      if (otherParticipant) {
        socket.to(otherParticipant.id).emit('user_typing', user.username);
      }
    }
  });

  socket.on('private_typing_stop', (data) => {
    const { chatId } = data;
    const user = users.get(socket.id);
    const chat = privateChats.get(chatId);
    
    if (user && chat) {
      const otherParticipant = chat.participants.find(p => p.id !== socket.id);
      if (otherParticipant) {
        socket.to(otherParticipant.id).emit('user_stop_typing', user.username);
      }
    }
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      users.delete(socket.id);
      socket.broadcast.emit('user_left', user.username);
      io.emit('user_list', Array.from(users.values()));
      
      // Clean up private chats where this user was a participant
      const chatsToRemove = [];
      for (const [chatId, chat] of privateChats.entries()) {
        if (chat.participants.some(p => p.id === socket.id)) {
          // Optionally notify other participant that user left
          const otherParticipant = chat.participants.find(p => p.id !== socket.id);
          if (otherParticipant) {
            socket.to(otherParticipant.id).emit('private_chat_participant_left', { chatId, username: user.username });
          }
          chatsToRemove.push(chatId);
        }
      }
      
      // Remove chats after iteration to avoid modification during iteration
      chatsToRemove.forEach(chatId => privateChats.delete(chatId));
      
      console.log(`${user.username} left the chat`);
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Chat server running on port ${PORT}`);
});