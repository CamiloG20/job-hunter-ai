import express from 'express';
import { getDb } from '../db/database.js';
import { answerQuestions } from '../services/gemini.js';

const router = express.Router();

router.post('/answer', async (req, res) => {
  try {
    const { questions } = req.body;
    if (!questions) {
      return res.status(400).json({ error: 'Debes enviar las preguntas.' });
    }

    const db = await getDb();
    const settingsRow = await db.all('SELECT key, value FROM settings WHERE key IN ("cv_text", "gemini_api_key")');
    const settings = Object.fromEntries(settingsRow.map(r => [r.key, r.value]));

    if (!settings.gemini_api_key) {
      return res.status(400).json({ error: 'Configura tu Gemini API Key en Configuración primero.' });
    }
    if (!settings.cv_text) {
      return res.status(400).json({ error: 'Asegúrate de haber guardado tu CV en Configuración.' });
    }

    const answers = await answerQuestions(questions, settings.cv_text, settings.gemini_api_key);
    res.json({ answers });
  } catch (err) {
    console.error('QA error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
