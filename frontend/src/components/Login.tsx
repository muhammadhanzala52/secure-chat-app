import React, { useState } from 'react';
import styled from 'styled-components';
import { authAPI } from '../services/api';
import { signalProtocolManager, arrayBufferToBase64 } from '../lib/signalProtocol';

const LoginContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
`;

const LoginForm = styled.div`
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  width: 350px;
`;

const Title = styled.h2`
  text-align: center;
  margin-bottom: 1.5rem;
  color: #333;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.75rem;
  margin: 0.5rem 0;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 1rem;
  transition: border-color 0.3s;

  &:focus {
    outline: none;
    border-color: #007bff;
    box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
  }
`;

const Button = styled.button`
  width: 100%;
  padding: 0.75rem;
  margin: 1rem 0;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s;
  
  &:hover {
    background-color: #0056b3;
  }
  
  &:disabled {
    background-color: #6c757d;
    cursor: not-allowed;
  }
`;

const SwitchButton = styled(Button)`
  background-color: #6c757d;
  
  &:hover {
    background-color: #5a6268;
  }
`;

const ErrorMessage = styled.div`
  color: #dc3545;
  margin-top: 1rem;
  text-align: center;
  padding: 0.5rem;
  background-color: #f8d7da;
  border: 1px solid #f5c6cb;
  border-radius: 4px;
`;

const SuccessMessage = styled.div`
  color: #155724;
  margin-top: 1rem;
  text-align: center;
  padding: 0.5rem;
  background-color: #d4edda;
  border: 1px solid #c3e6cb;
  border-radius: 4px;
`;

const InfoText = styled.div`
  margin-top: 1rem;
  font-size: 0.9rem;
  color: #666;
  text-align: center;
  
  p {
    margin: 0.25rem 0;
  }
`;

interface LoginProps {
  onLogin: (userData: any) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isRegistering) {
        // Registration flow
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long');
        }

        // Initialize signal protocol
        await signalProtocolManager.initialize();
        
        // Get public data for registration
        const publicData = await signalProtocolManager.getPublicData();
        
        // Register user with backend
        const response = await authAPI.register({
          username,
          password,
          publicIdentityKey: arrayBufferToBase64(publicData.identityKey),
          registrationId: publicData.registrationId,
          deviceId: 1,
          preKeys: publicData.preKeys,
          signedPreKey: publicData.signedPreKey
        });
        
        setSuccess('Account created successfully! You can now login.');
        setIsRegistering(false);
        setPassword('');
        
      } else {
        // Login flow
        const response = await authAPI.login({ username, password });
        
        // Initialize signal protocol with user's data
        await signalProtocolManager.initialize();
        
        onLogin({ 
          id: response.data.user.id,
          username: response.data.user.username,
          signalData: response.data.signalData
        });
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      setError(error.response?.data?.error || error.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegistering(!isRegistering);
    setError('');
    setSuccess('');
    setPassword('');
  };

  return (
    <LoginContainer>
      <LoginForm>
        <Title>{isRegistering ? 'Create Account' : 'Secure Chat Login'}</Title>
        
        <form onSubmit={handleSubmit}>
          <Input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={isLoading}
          />
          
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
          />
          
          <Button type="submit" disabled={isLoading || !username.trim() || !password.trim()}>
            {isLoading ? 'Processing...' : (isRegistering ? 'Create Account' : 'Sign In')}
          </Button>
        </form>
        
        <SwitchButton onClick={switchMode} disabled={isLoading}>
          {isRegistering ? 'Back to Login' : 'Create New Account'}
        </SwitchButton>
        
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {success && <SuccessMessage>{success}</SuccessMessage>}
        
        <InfoText>
          {isRegistering ? (
            <>
              <p>🔒 End-to-end encryption</p>
              <p>🔑 Your keys are generated locally</p>
              <p>💬 Secure messaging</p>
            </>
          ) : (
            <p>Enter your credentials to access secure messaging</p>
          )}
        </InfoText>
      </LoginForm>
    </LoginContainer>
  );
};

export default Login;