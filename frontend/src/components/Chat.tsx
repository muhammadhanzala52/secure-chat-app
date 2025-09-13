import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import ContactList from './ContactList';
import MessageView from './MessageView';

const ChatContainer = styled.div`
  display: flex;
  width: 100%;
  height: 100%;
`;

const Sidebar = styled.div`
  width: 300px;
  border-right: 1px solid #ddd;
  background-color: #f8f9fa;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
`;

interface ChatProps {
  user: any;
  onLogout: () => void;
}

const Chat: React.FC<ChatProps> = ({ user, onLogout }) => {
  const [selectedContact, setSelectedContact] = useState<any>(null);

  return (
    <ChatContainer>
      <Sidebar>
        <ContactList 
          user={user} 
          onSelectContact={setSelectedContact}
          onLogout={onLogout}
        />
      </Sidebar>
      <MainContent>
        {selectedContact ? (
          <MessageView user={user} contact={selectedContact} />
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            Select a contact to start chatting
          </div>
        )}
      </MainContent>
    </ChatContainer>
  );
};

export default Chat;