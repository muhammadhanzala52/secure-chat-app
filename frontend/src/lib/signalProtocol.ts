import {
  KeyHelper,
  SignalProtocolAddress,
  SessionBuilder,
  SessionCipher,
} from 'libsignal-protocol-typescript';

// Simple in-memory store implementation
class SignalStore {
  private identityKeyPair: any = null;
  private registrationId: number | null = null;
  private preKeys: Map<number, any> = new Map();
  private signedPreKeys: Map<number, any> = new Map();
  private sessions: Map<string, any> = new Map();
  private identities: Map<string, ArrayBuffer> = new Map();

  // Identity methods
  async getIdentityKeyPair(): Promise<any> {
    return this.identityKeyPair;
  }

  async getLocalRegistrationId(): Promise<number | null> {
    return this.registrationId;
  }

  async isTrustedIdentity(identifier: string, identityKey: ArrayBuffer, direction: number): Promise<boolean> {
    // For demo, trust all identities
    return true;
  }

  async loadIdentityKey(identifier: string): Promise<ArrayBuffer | undefined> {
    return this.identities.get(identifier);
  }

  async saveIdentity(identifier: string, identityKey: ArrayBuffer): Promise<boolean> {
    this.identities.set(identifier, identityKey);
    return true;
  }

  // PreKey methods
  async loadPreKey(keyId: number): Promise<any> {
    return this.preKeys.get(keyId);
  }

  async storePreKey(keyId: number, keyPair: any): Promise<void> {
    this.preKeys.set(keyId, keyPair);
  }

  async removePreKey(keyId: number): Promise<void> {
    this.preKeys.delete(keyId);
  }

  // Signed PreKey methods
  async loadSignedPreKey(keyId: number): Promise<any> {
    return this.signedPreKeys.get(keyId);
  }

  async storeSignedPreKey(keyId: number, keyPair: any): Promise<void> {
    this.signedPreKeys.set(keyId, keyPair);
  }

  async removeSignedPreKey(keyId: number): Promise<void> {
    this.signedPreKeys.delete(keyId);
  }

  // Session methods
  async loadSession(identifier: string): Promise<any> {
    return this.sessions.get(identifier);
  }

  async storeSession(identifier: string, record: any): Promise<void> {
    this.sessions.set(identifier, record);
  }

  async removeSession(identifier: string): Promise<void> {
    this.sessions.delete(identifier);
  }

  async removeAllSessions(identifier: string): Promise<void> {
    // Simple implementation - remove exact match
    this.sessions.delete(identifier);
  }

  // Helper methods
  setIdentityKeyPair(keyPair: any): void {
    this.identityKeyPair = keyPair;
  }

  setRegistrationId(id: number): void {
    this.registrationId = id;
  }
}

// Main Signal Protocol Manager
export class SignalProtocolManager {
  private store: SignalStore;

  constructor() {
    this.store = new SignalStore();
  }

  // Initialize with identity
  async initialize(): Promise<void> {
    const registrationId = KeyHelper.generateRegistrationId();
    this.store.setRegistrationId(registrationId);
    
    const identityKey = await KeyHelper.generateIdentityKeyPair();
    this.store.setIdentityKeyPair(identityKey);
  }

  // Generate prekeys
  async generatePreKeys(start: number, count: number): Promise<any[]> {
    const preKeys = [];
    
    for (let i = start; i < start + count; i++) {
      const preKey = await KeyHelper.generatePreKey(i);
      await this.store.storePreKey(preKey.keyId, preKey.keyPair);
      preKeys.push(preKey);
    }
    
    return preKeys;
  }

  // Generate signed prekey
  async generateSignedPreKey(keyId: number): Promise<any> {
    const identityKey = await this.store.getIdentityKeyPair();
    const signedPreKey = await KeyHelper.generateSignedPreKey(identityKey, keyId);
    await this.store.storeSignedPreKey(keyId, signedPreKey.keyPair);
    return signedPreKey;
  }

  // Get public data for registration
  async getPublicData(): Promise<any> {
    const identityKey = await this.store.getIdentityKeyPair();
    const registrationId = await this.store.getLocalRegistrationId();
    const preKeys = await this.generatePreKeys(1, 10);
    const signedPreKey = await this.generateSignedPreKey(1);

    return {
      identityKey: identityKey.pubKey,
      registrationId,
      preKeys: preKeys.map(preKey => ({
        keyId: preKey.keyId,
        publicKey: preKey.keyPair.pubKey
      })),
      signedPreKey: {
        keyId: signedPreKey.keyId,
        publicKey: signedPreKey.keyPair.pubKey,
        signature: signedPreKey.signature
      }
    };
  }

  // Process a prekey bundle from another user
  async processPreKeyBundle(userId: string, bundle: any): Promise<void> {
    const address = new SignalProtocolAddress(userId, 1);
    const sessionBuilder = new SessionBuilder(this.store as any, address);
    
    await sessionBuilder.processPreKey(bundle);
  }

  // Encrypt a message - FIXED: Convert Uint8Array to ArrayBuffer
  async encryptMessage(recipientId: string, message: string): Promise<string> {
    const address = new SignalProtocolAddress(recipientId, 1);
    const sessionCipher = new SessionCipher(this.store as any, address);
    
    // Convert string to ArrayBuffer (not Uint8Array)
    const encoder = new TextEncoder();
    const messageUint8 = encoder.encode(message);
    const messageBuffer = messageUint8.buffer; // Get the underlying ArrayBuffer
    
    const ciphertext = await sessionCipher.encrypt(messageBuffer);
    return JSON.stringify(ciphertext);
  }

  // Decrypt a message
  async decryptMessage(senderId: string, encryptedMessage: string): Promise<string> {
    const address = new SignalProtocolAddress(senderId, 1);
    const sessionCipher = new SessionCipher(this.store as any, address);
    
    const message = JSON.parse(encryptedMessage);
    
    try {
      // Try to decrypt as prekey message first
      const decrypted = await sessionCipher.decryptPreKeyWhisperMessage(message.body, 'binary');
      return new TextDecoder().decode(decrypted);
    } catch (error) {
      // If not a prekey message, try regular message
      const decrypted = await sessionCipher.decryptWhisperMessage(message.body, 'binary');
      return new TextDecoder().decode(decrypted);
    }
  }

  // Helper method to check if session exists
  async hasSession(userId: string): Promise<boolean> {
    const address = new SignalProtocolAddress(userId, 1);
    const session = await this.store.loadSession(address.toString());
    return !!session;
  }
}

// Utility functions
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Alternative utility function to convert string directly to ArrayBuffer
export function stringToArrayBuffer(str: string): ArrayBuffer {
  const encoder = new TextEncoder();
  const uint8Array = encoder.encode(str);
  return uint8Array.buffer;
}

// Alternative utility function to convert ArrayBuffer to string
export function arrayBufferToString(buffer: ArrayBuffer): string {
  const decoder = new TextDecoder();
  return decoder.decode(buffer);
}

// Create a singleton instance
export const signalProtocolManager = new SignalProtocolManager();