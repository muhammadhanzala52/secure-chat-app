import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'chatdb',
  password: process.env.DB_PASSWORD || 'your_password',
  port: parseInt(process.env.DB_PORT || '5432'),
});

// Function to initialize database schema
export async function initializeDatabase() {
  try {
    // Check if users table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'users'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('Initializing database schema...');
      
      // Read and execute the SQL schema file
      const schemaPath = path.join(__dirname, 'init.sql');
      const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
      
      await pool.query(schemaSQL);
      console.log('Database schema initialized successfully!');
    } else {
      console.log('Database schema already exists.');
    }
  } catch (error) {
    console.error('Database initialization error:', error);
    
    // If init.sql doesn't exist, create tables manually
    try {
      console.log('Falling back to manual schema creation...');
      await createTablesManually();
    } catch (fallbackError) {
      console.error('Fallback schema creation also failed:', fallbackError);
    }
  }
}

// Manual table creation as fallback
async function createTablesManually() {
  const createTablesSQL = `
    -- Create users table
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        public_identity_key TEXT NOT NULL,
        registration_id INTEGER NOT NULL,
        device_id INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Create prekeys table
    CREATE TABLE IF NOT EXISTS prekeys (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        key_id INTEGER NOT NULL,
        public_key TEXT NOT NULL,
        UNIQUE(user_id, key_id)
    );

    -- Create signed_prekeys table
    CREATE TABLE IF NOT EXISTS signed_prekeys (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        key_id INTEGER NOT NULL,
        public_key TEXT NOT NULL,
        signature TEXT NOT NULL,
        UNIQUE(user_id, key_id)
    );

    -- Create messages table
    CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        recipient_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        cipher_text TEXT NOT NULL,
        message_type VARCHAR(50) DEFAULT 'text',
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_delivered BOOLEAN DEFAULT FALSE
    );

    -- Create attachments table
    CREATE TABLE IF NOT EXISTS attachments (
        id SERIAL PRIMARY KEY,
        message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        data BYTEA NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  await pool.query(createTablesSQL);
  console.log('Tables created manually');
}

// Initialize database when this module is imported
initializeDatabase().catch(console.error);

export default pool;