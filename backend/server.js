import express from 'express';
import cors from 'cors';
import { getDb } from './db/database.js';
import jobsRouter from './routes/jobs.js';
import coverLetterRouter from './routes/coverLetter.js';
import applicationsRouter from './routes/applications.js';
import settingsRouter from './routes/settings.js';
import aiRouter from './routes/ai.js';
import { mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Ensure data directory exists
mkdirSync(join(__dirname, 'data'), { recursive: true });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '5mb' }));

// Initialize DB
getDb();

// Routes
app.use('/api/jobs', jobsRouter);
app.use('/api/cover-letter', coverLetterRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/ai', aiRouter);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.listen(PORT, () => {
  console.log(`\n🚀 Job Hunter API corriendo en http://localhost:${PORT}`);
  console.log(`📊 Frontend: http://localhost:5173\n`);
});
