import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import http from 'http';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import messageRoutes from './routes/messages';
import attachmentRoutes from './routes/attachments';

dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/attachments', attachmentRoutes);

// WebSocket connection for real-time messaging
const clients = new Map();

wss.on('connection', (ws, request) => {
  const userId = request.url?.split('?userId=')[1];
  
  if (userId) {
    clients.set(userId, ws);
    console.log(`User ${userId} connected`);
  }

  ws.on('message', (message) => {
    // Handle incoming messages
    console.log('Received:', message.toString());
  });

  ws.on('close', () => {
    if (userId) {
      clients.delete(userId);
      console.log(`User ${userId} disconnected`);
    }
  });
});

// Store WebSocket clients for later use
app.set('websocketClients', clients);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export { app, server, wss, clients };