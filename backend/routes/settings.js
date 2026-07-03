import express from 'express';
import { getDb } from '../db/database.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const rows = await db.all('SELECT key, value FROM settings');
    const settings = Object.fromEntries(rows.map(r => [r.key, r.value]));

    if (settings.gemini_api_key) {
      settings.gemini_api_key_set = true;
      settings.gemini_api_key = settings.gemini_api_key.substring(0, 6) + '••••••••••••••••';
    } else {
      settings.gemini_api_key_set = false;
    }

    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const db = await getDb();
    const allowed = ['gemini_api_key', 'cv_text', 'search_keywords', 'search_modality', 'search_location'];
    
    await db.exec('BEGIN TRANSACTION');
    try {
      for (const [key, value] of Object.entries(req.body)) {
        if (allowed.includes(key)) {
          await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
        }
      }
      await db.exec('COMMIT');
    } catch (e) {
      await db.exec('ROLLBACK');
      throw e;
    }
    
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
