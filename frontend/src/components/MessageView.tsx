import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import { messagesAPI } from '../services/api';
import { webSocketService } from '../services/websocket';
import { signalProtocolManager } from '../lib/signalProtocol';


const MessageViewContainer = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const Header = styled.div`
  padding: 1rem;
  border-bottom: 1px solid #ddd;
  background-color: #f8f9fa;
  
  h3 {
    margin: 0;
    color: #333;
  }
`;

const MessagesContainer = styled.div`
  flex: 1;
  padding: 1rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  background-color: #f0f2f5;
`;

const MessageBubble = styled.div<{ isOwn: boolean }>`
  max-width: 70%;
  padding: 0.75rem 1rem;
  margin: 0.5rem 0;
  border-radius: 18px;
  align-self: ${props => props.isOwn ? 'flex-end' : 'flex-start'};
  background-color: ${props => props.isOwn ? '#007bff' : '#e9ecef'};
  color: ${props => props.isOwn ? 'white' : 'black'};
  word-wrap: break-word;
`;

const InputContainer = styled.div`
  padding: 1rem;
  border-top: 1px solid #ddd;
  display: flex;
  align-items: center;
  background-color: white;
`;

const MessageInput = styled.input`
  flex: 1;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 20px;
  margin-right: 0.5rem;
  font-size: 1rem;
  
  &:focus {
    outline: none;
    border-color: #007bff;
  }
`;

const SendButton = styled.button`
  padding: 0.75rem 1.5rem;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  font-size: 1rem;
  
  &:hover {
    background-color: #0056b3;
  }
  
  &:disabled {
    background-color: #6c757d;
    cursor: not-allowed;
  }
`;

const FileButton = styled.button`
  padding: 0.75rem;
  margin-right: 0.5rem;
  background-color: #6c757d;
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:hover {
    background-color: #5a6268;
  }
`;

const FileInput = styled.input`
  display: none;
`;

const LoadingMessage = styled.div`
  padding: 1rem;
  text-align: center;
  color: #666;
  font-style: italic;
`;

const ErrorMessage = styled.div`
  padding: 0.5rem;
  margin: 0.5rem;
  background-color: #f8d7da;
  color: #721c24;
  border-radius: 4px;
  text-align: center;
  border: 1px solid #f5c6cb;
`;

interface MessageViewProps {
  user: any;
  contact: any;
}

const MessageView: React.FC<MessageViewProps> = ({ user, contact }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contact && user) {
      loadMessages();
      
      // Listen for new messages via WebSocket
      const unsubscribe = webSocketService.onMessage((data) => {
        console.log('WebSocket message received:', data);
        if (data.type === 'new_message' && data.senderId === contact.id) {
          setMessages(prev => [...prev, {
            id: data.messageId,
            sender_id: data.senderId,
            recipient_id: user.id,
            cipher_text: data.cipherText,
            timestamp: data.timestamp,
            is_delivered: true
          }]);
        }
      });
      
      return unsubscribe;
    }
  }, [contact, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    if (!contact || !user) return;
    
    try {
      setLoading(true);
      setError('');
      const response = await messagesAPI.getMessages(user.id, contact.id);
      setMessages(response.data);
    } catch (error: any) {
      console.error('Error loading messages:', error);
      setError(error.response?.data?.error || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
  if (!newMessage.trim() || isEncrypting || !contact || !user) return;

  setIsEncrypting(true);
  setError('');

  try {
    // Encrypt the message
    const encryptedMessage = await signalProtocolManager.encryptMessage(
      contact.id.toString(),
      newMessage
    );

    // Ensure cipherText is a string
    const cipherText =
      typeof encryptedMessage === 'string'
        ? encryptedMessage
        : JSON.stringify(encryptedMessage);

    // Debug: log what we’re sending
    console.log('Sending payload:', {
      senderId: user.id,
      recipientId: contact.id,
      cipherText,
      messageType: 'text',
    });

    // Send the encrypted message to the server
    const response = await messagesAPI.send({
      senderId: user.id,
      recipientId: contact.id,
      cipherText,
      messageType: 'text',
    });

    // Add the message locally
    setMessages((prev) => [
      ...prev,
      {
        id: response.data.messageId,
        sender_id: user.id,
        recipient_id: contact.id,
        cipher_text: cipherText,
        timestamp: response.data.timestamp,
        is_delivered: true,
      },
    ]);

    setNewMessage('');
  } catch (error: any) {
    console.error('Error sending message:', error);
    setError(error.response?.data?.error || 'Failed to send message');
  } finally {
    setIsEncrypting(false);
  }
};


  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File upload implementation would go here
    alert('File upload functionality would be implemented here');
  };

  if (!contact) {
    return (
      <MessageViewContainer>
        <Header>
          <h3>Select a contact</h3>
        </Header>
        <MessagesContainer>
          <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
            Select a contact from the list to start chatting
          </div>
        </MessagesContainer>
      </MessageViewContainer>
    );
  }

  return (
    <MessageViewContainer>
      <Header>
        <h3>{contact.username}</h3>
      </Header>
      
      <MessagesContainer>
        {loading ? (
          <LoadingMessage>Loading messages...</LoadingMessage>
        ) : error ? (
          <ErrorMessage>{error}</ErrorMessage>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map(message => (
            <MessageBubble
              key={message.id}
              isOwn={message.sender_id === user.id}
            >
              {message.cipher_text}
            </MessageBubble>
          ))
        )}
        <div ref={messagesEndRef} />
      </MessagesContainer>
      
      <InputContainer>
        <FileButton onClick={() => fileInputRef.current?.click()}>
          📎
        </FileButton>
        <FileInput
          ref={fileInputRef}
          type="file"
          onChange={handleFileUpload}
        />
        
        <MessageInput
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type a message..."
          disabled={isEncrypting}
        />
        
        <SendButton
          onClick={handleSendMessage}
          disabled={isEncrypting || !newMessage.trim()}
        >
          {isEncrypting ? '...' : 'Send'}
        </SendButton>
      </InputContainer>
    </MessageViewContainer>
  );
};

export default MessageView;