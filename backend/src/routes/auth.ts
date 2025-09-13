import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../database/db';


const router = express.Router();

// Add this to your backend/src/routes/auth.ts
router.get('/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() as current_time');
    res.json({ 
      success: true, 
      message: 'Database connection successful',
      time: result.rows[0].current_time 
    });
  } catch (error) {
    console.error('Database connection error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Database connection failed',
      error: (error as Error).message 
    });
  }
});

// Add detailed logging middleware
router.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// User registration
router.post('/register', async (req, res) => {
  try {
    console.log('Registration request body:', req.body);
    
    const { username, password, publicIdentityKey, registrationId, deviceId, preKeys, signedPreKey } = req.body;

    // Validate input
    if (!username || !password) {
      console.log('Missing username or password');
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Check if user already exists
    console.log('Checking if user exists:', username);
    const userCheck = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
    
    if (userCheck.rows.length > 0) {
      console.log('User already exists:', username);
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    console.log('Hashing password for user:', username);
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Insert user
    console.log('Inserting user into database:', username);
    const userResult = await pool.query(
      'INSERT INTO users (username, password_hash, public_identity_key, registration_id, device_id) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [username, hashedPassword, publicIdentityKey, registrationId, deviceId || 1]
    );

    const userId = userResult.rows[0].id;
    console.log('User created with ID:', userId);

    // Insert prekeys
    console.log('Inserting prekeys for user:', userId);
    for (const preKey of preKeys) {
      await pool.query(
        'INSERT INTO prekeys (user_id, key_id, public_key) VALUES ($1, $2, $3)',
        [userId, preKey.keyId, preKey.publicKey]
      );
    }

    // Insert signed prekey
    console.log('Inserting signed prekey for user:', userId);
    await pool.query(
      'INSERT INTO signed_prekeys (user_id, key_id, public_key, signature) VALUES ($1, $2, $3, $4)',
      [userId, signedPreKey.keyId, signedPreKey.publicKey, signedPreKey.signature]
    );

    console.log('Registration successful for user:', username);
    res.status(201).json({ 
      message: 'User registered successfully', 
      userId,
      username 
    });
  } catch (error) {
    console.error('Registration error details:', error);
    res.status(500).json({ error: 'Internal server error - ' + (error as Error).message });
  }
});

// User login
router.post('/login', async (req, res) => {
  try {
    console.log('Login request body:', req.body);
    
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      console.log('Missing username or password for login');
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find user
    console.log('Looking for user:', username);
    const userResult = await pool.query(
      'SELECT id, username, password_hash FROM users WHERE username = $1',
      [username]
    );

    if (userResult.rows.length === 0) {
      console.log('User not found:', username);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = userResult.rows[0];
    console.log('User found:', user.id);

    // Verify password
    console.log('Verifying password for user:', user.id);
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      console.log('Invalid password for user:', user.id);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('Password verified for user:', user.id);

    // Get user's signal data
    const preKeysResult = await pool.query(
      'SELECT key_id, public_key FROM prekeys WHERE user_id = $1',
      [user.id]
    );

    const signedPreKeyResult = await pool.query(
      'SELECT key_id, public_key, signature FROM signed_prekeys WHERE user_id = $1',
      [user.id]
    );

    const identityKeyResult = await pool.query(
      'SELECT public_identity_key, registration_id FROM users WHERE id = $1',
      [user.id]
    );

    console.log('Login successful for user:', user.id);
    res.json({
      user: {
        id: user.id,
        username: user.username
      },
      signalData: {
        identityKey: identityKeyResult.rows[0].public_identity_key,
        registrationId: identityKeyResult.rows[0].registration_id,
        preKeys: preKeysResult.rows,
        signedPreKey: signedPreKeyResult.rows[0]
      }
    });
  } catch (error) {
    console.error('Login error details:', error);
    res.status(500).json({ error: 'Internal server error - ' + (error as Error).message });
  }
});

// Get all users (for contact list)
router.get('/users', async (req, res) => {
  try {
    console.log('Fetching all users');
    const usersResult = await pool.query(
      'SELECT id, username FROM users ORDER BY username'
    );

    console.log('Found users:', usersResult.rows.length);
    res.json(usersResult.rows);
  } catch (error) {
    console.error('Users fetch error:', error);
    res.status(500).json({ error: 'Internal server error - ' + (error as Error).message });
  }
});

export default router;