import express from 'express';
import { getDb } from '../db/database.js';

const router = express.Router();
const VALID_STATUSES = ['applied', 'in_progress', 'interview', 'offer', 'rejected'];

router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const apps = await db.all('SELECT * FROM applications ORDER BY applied_at DESC');
    res.json({ applications: apps });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const db = await getDb();
    const { job_id, job_title, company, job_url, cover_letter, notes } = req.body;

    if (!job_title || !company) {
      return res.status(400).json({ error: 'job_title y company son requeridos' });
    }

    const result = await db.run(`
      INSERT INTO applications (job_id, job_title, company, job_url, cover_letter, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [job_id || null, job_title, company, job_url || null, cover_letter || null, notes || null]);

    const app = await db.get('SELECT * FROM applications WHERE id = ?', [result.lastID]);
    res.status(201).json({ application: app });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const db = await getDb();
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Estado inválido. Usa: ${VALID_STATUSES.join(', ')}` });
    }

    const existing = await db.get('SELECT id FROM applications WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Postulación no encontrada' });

    await db.run('UPDATE applications SET status = ? WHERE id = ?', [status, req.params.id]);
    const app = await db.get('SELECT * FROM applications WHERE id = ?', [req.params.id]);
    res.json({ application: app });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/notes', async (req, res) => {
  try {
    const db = await getDb();
    const { notes } = req.body;

    const existing = await db.get('SELECT id FROM applications WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Postulación no encontrada' });

    await db.run('UPDATE applications SET notes = ? WHERE id = ?', [notes, req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const db = await getDb();

    // Verificar existencia antes de borrar
    const existing = await db.get('SELECT id FROM applications WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Postulación no encontrada' });

    await db.run('DELETE FROM applications WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
