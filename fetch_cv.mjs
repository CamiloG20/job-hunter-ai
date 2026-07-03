import { getDb } from './backend/db/database.js';
const db = await getDb();
const row = await db.get("SELECT value FROM settings WHERE key='cv_text'");
console.log(row ? row.value : 'No CV found');
