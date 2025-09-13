import express from 'express';
import pool from '../database/db';

const router = express.Router();

// Send a message
router.post('/send', async (req, res) => {
  try {
    console.log('Message send request received:', req.body);
    
    const { senderId, recipientId, cipherText, messageType } = req.body;

    // Validate input
    if (!senderId || !recipientId || !cipherText) {
      console.log('Missing required fields:', { senderId, recipientId, cipherText });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log('Inserting message into database...');
    const result = await pool.query(
      'INSERT INTO messages (sender_id, recipient_id, cipher_text, message_type) VALUES ($1, $2, $3, $4) RETURNING id, timestamp',
      [senderId, recipientId, cipherText, messageType || 'text']
    );

    const messageId = result.rows[0].id;
    const timestamp = result.rows[0].timestamp;
    
    console.log('Message inserted successfully. ID:', messageId);

    // Notify recipient via WebSocket if online
    const clients = req.app.get('websocketClients');
    const recipientClient = clients.get(recipientId.toString());
    
    if (recipientClient && recipientClient.readyState === 1) {
      console.log('Recipient is online, sending WebSocket notification');
      recipientClient.send(JSON.stringify({
        type: 'new_message',
        messageId: messageId,
        senderId: senderId,
        cipherText: cipherText,
        timestamp: timestamp
      }));
    } else {
      console.log('Recipient is offline or WebSocket not connected');
    }

    res.status(201).json({ 
      message: 'Message sent successfully', 
      messageId: messageId,
      timestamp: timestamp
    });

  } catch (error) {
    console.error('Message send error details:', error);
    res.status(500).json({ error: 'Internal server error - ' + (error as Error).message });
  }
});

// Get messages for a user
router.get('/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const { contactId } = req.query;

    console.log('Fetching messages for user:', userId, 'contact:', contactId);

    if (!contactId) {
      return res.status(400).json({ error: 'contactId is required' });
    }

    let query = `
      SELECT m.id, m.sender_id, m.recipient_id, m.cipher_text, m.message_type, m.timestamp, m.is_delivered,
             u1.username as sender_name, u2.username as recipient_name
      FROM messages m
      JOIN users u1 ON m.sender_id = u1.id
      JOIN users u2 ON m.recipient_id = u2.id
      WHERE (m.sender_id = $1 AND m.recipient_id = $2) OR (m.sender_id = $2 AND m.recipient_id = $1)
      ORDER BY m.timestamp ASC
    `;

    const result = await pool.query(query, [userId, contactId]);
    console.log('Found', result.rows.length, 'messages');

    res.json(result.rows);
  } catch (error) {
    console.error('Messages fetch error:', error);
    res.status(500).json({ error: 'Internal server error - ' + (error as Error).message });
  }
});

router.post('/send', async (req, res) => {
  try {
    console.log('Message send request received:', req.body);
    
    let { senderId, recipientId, cipherText, messageType } = req.body;

    // Handle different cipherText formats
    if (typeof cipherText === 'object') {
      console.log('CipherText is object, stringifying...');
      cipherText = JSON.stringify(cipherText);
    }

    // Validate input
    if (!senderId || !recipientId || !cipherText) {
      console.log('Missing required fields:', { senderId, recipientId, cipherText });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log('Inserting message into database...');
    const result = await pool.query(
      'INSERT INTO messages (sender_id, recipient_id, cipher_text, message_type) VALUES ($1, $2, $3, $4) RETURNING id, timestamp',
      [senderId, recipientId, cipherText, messageType || 'text']
    );

    // ... rest of the code
  } catch (error) {
    console.error('Message send error details:', error);
    res.status(500).json({ error: 'Internal server error - ' + (error as Error).message });
  }
});

export default router;