import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { authAPI } from '../services/api';

const ContactListContainer = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
`;

const Header = styled.div`
  padding: 1rem;
  border-bottom: 1px solid #ddd;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: white;
`;

const ContactItem = styled.div<{ selected: boolean }>`
  padding: 1rem;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  background-color: ${props => props.selected ? '#e3f2fd' : 'transparent'};
  
  &:hover {
    background-color: ${props => props.selected ? '#e3f2fd' : '#f0f0f0'};
  }
`;

const LogoutButton = styled.button`
  padding: 0.5rem 1rem;
  background-color: #dc3545;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  
  &:hover {
    background-color: #c82333;
  }
`;

const LoadingMessage = styled.div`
  padding: 2rem;
  text-align: center;
  color: #666;
  font-style: italic;
`;

const ErrorMessage = styled.div`
  padding: 1rem;
  margin: 0.5rem;
  background-color: #f8d7da;
  color: #721c24;
  border-radius: 4px;
  text-align: center;
  border: 1px solid #f5c6cb;
`;

const ContactsContainer = styled.div`
  flex: 1;
  overflow-y: auto;
`;

const NoContactsMessage = styled.div`
  padding: 2rem;
  text-align: center;
  color: #666;
  font-style: italic;
`;

const ContactName = styled.div`
  font-weight: 500;
  color: #333;
`;

const ContactStatus = styled.div`
  font-size: 0.8rem;
  color: #28a745;
  margin-top: 0.25rem;
`;

const UserInfo = styled.div`
  padding: 1rem;
  border-bottom: 1px solid #ddd;
  background-color: white;
  
  h4 {
    margin: 0 0 0.5rem 0;
    color: #333;
  }
  
  p {
    margin: 0;
    color: #666;
    font-size: 0.9rem;
  }
`;

interface ContactListProps {
  user: any;
  onSelectContact: (contact: any) => void;
  onLogout: () => void;
}

const ContactList: React.FC<ContactListProps> = ({ user, onSelectContact, onLogout }) => {
  const [contacts, setContacts] = useState<any[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadContacts();
  }, [user]);

  const loadContacts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await authAPI.getUsers();
      
      // Filter out the current user from contacts
      const filteredContacts = response.data.filter((contact: any) => contact.id !== user.id);
      setContacts(filteredContacts);
    } catch (error: any) {
      console.error('Error loading contacts:', error);
      setError(error.response?.data?.error || 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleContactSelect = (contact: any) => {
    setSelectedContactId(contact.id);
    onSelectContact(contact);
  };

  return (
    <ContactListContainer>
      <Header>
        <h3>Contacts</h3>
        <LogoutButton onClick={onLogout}>Logout</LogoutButton>
      </Header>

      <UserInfo>
        <h4>Logged in as</h4>
        <p>{user.username}</p>
      </UserInfo>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      
      <ContactsContainer>
        {loading ? (
          <LoadingMessage>Loading contacts...</LoadingMessage>
        ) : contacts.length === 0 ? (
          <NoContactsMessage>No other users found</NoContactsMessage>
        ) : (
          contacts.map(contact => (
            <ContactItem
              key={contact.id}
              selected={selectedContactId === contact.id}
              onClick={() => handleContactSelect(contact)}
            >
              <ContactName>{contact.username}</ContactName>
              <ContactStatus>Online</ContactStatus>
            </ContactItem>
          ))
        )}
      </ContactsContainer>
    </ContactListContainer>
  );
};

export default ContactList;