import express from 'express';
import { getDb } from '../db/database.js';
import { generateCoverLetter } from '../services/gemini.js';

const router = express.Router();

router.post('/generate', async (req, res) => {
  try {
    const { jobId, jobData } = req.body;
    const db = await getDb();

    const settingsRows = await db.all('SELECT key, value FROM settings');
    const settings = Object.fromEntries(settingsRows.map(r => [r.key, r.value]));

    if (!settings.gemini_api_key) {
      return res.status(400).json({ error: 'Configura tu Gemini API Key primero en Configuración.' });
    }
    if (!settings.cv_text) {
      return res.status(400).json({ error: 'Configura tu CV en texto en Configuración.' });
    }

    let job = jobData;
    if (!job && jobId) {
      job = await db.get('SELECT * FROM jobs WHERE id = ?', [jobId]);
    }
    if (!job) return res.status(404).json({ error: 'Oferta no encontrada' });

    // Pass apiKey directly — no extra DB query inside gemini service
    const letter = await generateCoverLetter(job, settings.cv_text, settings.gemini_api_key);
    res.json({ letter });
  } catch (err) {
    console.error('Cover letter error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
