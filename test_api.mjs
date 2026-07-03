import { getDb } from './backend/db/database.js';
const db = await getDb();
const row = await db.get("SELECT value FROM settings WHERE key='gemini_api_key'");
const apiKey = row.value;

const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ contents: [{ parts: [{ text: 'Hello' }] }] })
});
console.log(res.status);
console.log(await res.text());
