import express from 'express';
import multer from 'multer';
import pool from '../database/db';

const router = express.Router();
const upload = multer();

// Upload an attachment
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const { messageId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const result = await pool.query(
      'INSERT INTO attachments (message_id, file_name, mime_type, data) VALUES ($1, $2, $3, $4) RETURNING id',
      [messageId, file.originalname, file.mimetype, file.buffer]
    );

    res.status(201).json({ 
      message: 'File uploaded successfully', 
      attachmentId: result.rows[0].id 
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Download an attachment
router.get('/:attachmentId', async (req, res) => {
  try {
    const attachmentId = req.params.attachmentId;

    const result = await pool.query(
      'SELECT file_name, mime_type, data FROM attachments WHERE id = $1',
      [attachmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Attachment not found' });
    }

    const attachment = result.rows[0];
    
    res.setHeader('Content-Type', attachment.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${attachment.file_name}"`);
    res.send(attachment.data);
  } catch (error) {
    console.error('File download error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;