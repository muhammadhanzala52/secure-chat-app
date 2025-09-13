import ReconnectingWebSocket from 'reconnecting-websocket';

class WebSocketService {
  private socket: ReconnectingWebSocket | null = null;
  private messageHandlers: ((data: any) => void)[] = [];

  connect(userId: string) {
    console.log('Connecting WebSocket for user:', userId);
    this.socket = new ReconnectingWebSocket(`ws://localhost:4000?userId=${userId}`);
    
    this.socket.addEventListener('open', () => {
      console.log('WebSocket connected successfully');
    });
    
    this.socket.addEventListener('message', (event) => {
      try {
        console.log('WebSocket raw message:', event.data);
        const data = JSON.parse(event.data);
        console.log('WebSocket parsed message:', data);
        this.messageHandlers.forEach(handler => handler(data));
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });
    
    this.socket.addEventListener('close', () => {
      console.log('WebSocket disconnected');
    });
    
    this.socket.addEventListener('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  onMessage(handler: (data: any) => void) {
    this.messageHandlers.push(handler);
    return () => {
      this.messageHandlers = this.messageHandlers.filter(h => h !== handler);
    };
  }

  sendMessage(message: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      console.log('Sending WebSocket message:', message);
      this.socket.send(JSON.stringify(message));
    } else {
      console.log('WebSocket not connected, cannot send message');
    }
  }

  getConnectionState() {
    return this.socket ? this.socket.readyState : WebSocket.CLOSED;
  }
}

export const webSocketService = new WebSocketService();