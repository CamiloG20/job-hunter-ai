import express from 'express';
import { getDb } from '../db/database.js';
import { searchJobs as searchGetOnBoard } from '../services/getonboard.js';
import { searchJobs as searchTorre } from '../services/torre.js';
import { searchJobs as searchComputrabajo } from '../services/computrabajo.js';
import { searchJobs as searchLinkedIn } from '../services/linkedin.js';
import { scoreJobMatch, generateCoverLetter } from '../services/gemini.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const { source, minScore, saved } = req.query;
    let query = 'SELECT * FROM jobs';
    const params = [];
    const conditions = [];

    if (source) { conditions.push('source = ?'); params.push(source); }
    if (minScore) { conditions.push('match_score >= ?'); params.push(parseInt(minScore)); }
    if (saved === 'true') { conditions.push('is_saved = 1'); }

    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY match_score DESC, fetched_at DESC LIMIT 100';

    const jobs = await db.all(query, params);
    res.json({ jobs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// /stats debe estar ANTES de /:id/save para evitar conflictos de rutas
router.get('/stats', async (req, res) => {
  try {
    const db = await getDb();
    const totalJobs = (await db.get('SELECT COUNT(*) as count FROM jobs')).count;
    const todayJobs = (await db.get("SELECT COUNT(*) as count FROM jobs WHERE date(fetched_at) = date('now')")).count;
    const totalApps = (await db.get('SELECT COUNT(*) as count FROM applications')).count;
    const byStatus = await db.all("SELECT status, COUNT(*) as count FROM applications GROUP BY status");
    const avgScore = (await db.get('SELECT AVG(match_score) as avg FROM jobs WHERE match_score > 0')).avg;
    const topSources = await db.all('SELECT source, COUNT(*) as count FROM jobs GROUP BY source');

    res.json({ totalJobs, todayJobs, totalApps, byStatus, avgScore: Math.round(avgScore || 0), topSources });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Función interna compartida: busca en todas las fuentes, evalúa con Gemini,
 * guarda en DB y devuelve los jobs scored.
 */
async function fetchAndScoreJobs(db, settings) {
  const keywords = (settings.search_keywords || 'Full-Stack,NestJS,Vue').split(',').map(k => k.trim());
  const location = settings.search_location || 'Quito, Ecuador';
  const cvText = settings.cv_text || '';
  const apiKey = settings.gemini_api_key || '';

  const [gobJobs, torreJobs, compuJobs, liJobs] = await Promise.allSettled([
    searchGetOnBoard([...keywords, location]),
    searchTorre([...keywords, location]),
    searchComputrabajo([...keywords, location]),
    searchLinkedIn([...keywords])
  ]);

  const gobResults  = gobJobs.status  === 'fulfilled' ? gobJobs.value  : [];
  const torreResults = torreJobs.status === 'fulfilled' ? torreJobs.value : [];
  const compuResults = compuJobs.status === 'fulfilled' ? compuJobs.value : [];
  const liResults   = liJobs.status   === 'fulfilled' ? liJobs.value   : [];

  console.log(`📊 Fuentes: GetOnBoard(${gobResults.length}) Torre(${torreResults.length}) Computrabajo(${compuResults.length}) LinkedIn(${liResults.length})`);

  // Intercalar resultados para diversidad de fuentes
  const allJobs = [];
  const maxLen = Math.max(gobResults.length, torreResults.length, compuResults.length, liResults.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < gobResults.length)  allJobs.push(gobResults[i]);
    if (i < torreResults.length) allJobs.push(torreResults[i]);
    if (i < compuResults.length) allJobs.push(compuResults[i]);
    if (i < liResults.length)   allJobs.push(liResults[i]);
  }

  const jobsToScore = allJobs.slice(0, 20);
  const scored = [];

  for (const job of jobsToScore) {
    let matchScore = 0;
    let matchReason = 'Sin evaluar — configura tu API Key de Gemini';

    if (cvText && apiKey) {
      try {
        const result = await scoreJobMatch(job, cvText, apiKey);
        matchScore = result.score;
        matchReason = result.reason;
      } catch (e) {
        console.warn(`Score error for ${job.id}:`, e.message);
      }
    }

    await db.run(`
      INSERT OR REPLACE INTO jobs
        (id, source, title, company, location, modality, salary, description, url, stack, match_score, match_reason, fetched_at)
      VALUES
        ($id, $source, $title, $company, $location, $modality, $salary, $description, $url, $stack, $match_score, $match_reason, $fetched_at)
    `, {
      $id: job.id, $source: job.source, $title: job.title, $company: job.company,
      $location: job.location || null, $modality: job.modality || null, $salary: job.salary || null,
      $description: (job.description || '').substring(0, 2000), $url: job.url, $stack: job.stack || '',
      $match_score: matchScore, $match_reason: matchReason, $fetched_at: job.fetched_at
    });

    scored.push({ ...job, match_score: matchScore, match_reason: matchReason });
  }

  return { scored, apiKey, cvText, settings };
}

// ── MODO 1: Solo buscar y evaluar ────────────────────────────────────────────
router.post('/search', async (req, res) => {
  try {
    const db = await getDb();
    const settingsRow = await db.all('SELECT key, value FROM settings');
    const settings = Object.fromEntries(settingsRow.map(r => [r.key, r.value]));

    const { scored } = await fetchAndScoreJobs(db, settings);
    res.json({ count: scored.length, jobs: scored });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── MODO 2: Buscar + auto-generar carta y postular para todos los que superen el umbral ─
router.post('/search-and-apply', async (req, res) => {
  try {
    const db = await getDb();
    const settingsRow = await db.all('SELECT key, value FROM settings');
    const settings = Object.fromEntries(settingsRow.map(r => [r.key, r.value]));

    if (!settings.gemini_api_key) {
      return res.status(400).json({ error: 'Configura tu Gemini API Key para usar el modo automático.' });
    }
    if (!settings.cv_text) {
      return res.status(400).json({ error: 'Configura tu CV en Configuración para usar el modo automático.' });
    }

    const threshold = parseInt(settings.auto_apply_threshold || '70', 10);
    const { scored, apiKey, cvText } = await fetchAndScoreJobs(db, settings);

    // Filtrar jobs que superan el umbral y no tienen ya una postulación
    const eligible = scored.filter(j => j.match_score >= threshold);
    console.log(`🤖 Auto-postular: ${eligible.length} ofertas con score ≥ ${threshold}`);

    const autoApplied = [];
    const errors = [];

    for (const job of eligible) {
      // Evitar duplicados: no postular si ya existe una aplicación para este job
      const existing = await db.get('SELECT id FROM applications WHERE job_id = ?', [job.id]);
      if (existing) continue;

      try {
        // Generar carta de presentación
        const letter = await generateCoverLetter(job, cvText, apiKey);

        // Guardar postulación automáticamente
        const result = await db.run(`
          INSERT INTO applications (job_id, job_title, company, job_url, cover_letter, notes, status)
          VALUES (?, ?, ?, ?, ?, ?, 'applied')
        `, [
          job.id, job.title, job.company, job.url, letter,
          `Auto-postulado | Score: ${job.match_score}/100 | ${job.match_reason}`
        ]);

        autoApplied.push({
          id: result.lastID,
          job_title: job.title,
          company: job.company,
          match_score: job.match_score,
          url: job.url
        });

        console.log(`✅ Auto-postulado: ${job.title} @ ${job.company} (${job.match_score})`);
      } catch (e) {
        console.warn(`❌ Error auto-postulando ${job.id}:`, e.message);
        errors.push({ job: job.title, company: job.company, error: e.message });
      }
    }

    res.json({
      totalFound: scored.length,
      threshold,
      eligible: eligible.length,
      autoApplied: autoApplied.length,
      applied: autoApplied,
      errors,
    });
  } catch (err) {
    console.error('Auto-apply error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/save', async (req, res) => {
  try {
    const db = await getDb();
    const job = await db.get('SELECT * FROM jobs WHERE id = ?', req.params.id);
    if (!job) return res.status(404).json({ error: 'Oferta no encontrada' });

    await db.run('UPDATE jobs SET is_saved = ? WHERE id = ?', [job.is_saved ? 0 : 1, req.params.id]);
    res.json({ saved: !job.is_saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
