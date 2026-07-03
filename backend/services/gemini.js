const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

/**
 * Parsea el error de Gemini API y devuelve un mensaje legible SIN exponer
 * el API key ni el JSON crudo interno.
 */
function parseGeminiError(status, body) {
  try {
    const json = JSON.parse(body);
    const msg = json?.error?.message || '';
    const code = json?.error?.code || status;

    if (status === 429 || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate')) {
      return `Límite de cuota de Gemini alcanzado. Espera unos minutos e intenta de nuevo. (HTTP ${code})`;
    }
    if (status === 400) {
      return `Solicitud inválida a Gemini: ${msg || 'Verifica tu API Key y el formato del CV.'}`;
    }
    if (status === 401 || status === 403) {
      return `API Key de Gemini inválida o sin permisos. Verifica tu clave en Configuración.`;
    }
    if (msg) return `Error de Gemini: ${msg}`;
    return `Error de Gemini (HTTP ${code}). Intenta de nuevo.`;
  } catch {
    return `Error de Gemini (HTTP ${status}). Intenta de nuevo.`;
  }
}

export async function scoreJobMatch(job, cvText, apiKey) {
  if (!apiKey) throw new Error('Gemini API Key no configurada');

  const prompt = `Eres un evaluador experto de ofertas de trabajo. Analiza qué tan bien encaja este candidato con esta oferta.

PERFIL DEL CANDIDATO (CV):
${cvText}

OFERTA DE TRABAJO:
Título: ${job.title}
Empresa: ${job.company}
Ubicación: ${job.location || 'No especificada'}
Stack/Tecnologías: ${job.stack || 'No especificado'}
Descripción: ${job.description?.substring(0, 1000) || 'No disponible'}

Responde ÚNICAMENTE en este formato JSON (sin markdown, sin explicaciones adicionales):
{
  "score": <número del 0 al 100>,
  "reason": "<explicación breve de 1-2 oraciones del por qué de ese puntaje>",
  "highlights": ["<punto fuerte 1>", "<punto fuerte 2>"],
  "gaps": ["<brecha 1 si hay>"]
}`;

  const response = await fetch(`${GEMINI_API_BASE}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 512, responseMimeType: "application/json" }
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(parseGeminiError(response.status, body));
  }

  const data = await response.json();
  const text = data.candidates[0].content.parts[0].text.trim();

  return JSON.parse(text);
}

export async function generateCoverLetter(job, cvText, apiKey) {
  if (!apiKey) throw new Error('Gemini API Key no configurada');

  const prompt = `Eres un experto redactor de cartas de presentación. Crea una carta de presentación profesional en español para esta oferta.

PERFIL DEL CANDIDATO (CV):
${cvText}

OFERTA DE TRABAJO:
Título: ${job.title}
Empresa: ${job.company}
Ubicación: ${job.location || 'No especificada'}
Stack: ${job.stack || 'No especificado'}
Descripción: ${job.description?.substring(0, 1500) || 'No disponible'}

INSTRUCCIONES:
- Máximo 3 párrafos cortos (no más de 200 palabras en total)
- Tono profesional pero cercano
- Menciona 2-3 logros concretos del CV que sean relevantes para esta oferta
- Si la oferta es de Quito/Ecuador, haz énfasis en tu disponibilidad o ubicación
- No incluyas "Estimado/a Sr./Sra." ni despedidas formales, solo el cuerpo de la carta
- Usa la fórmula: Gancho inicial → Logros relevantes → Por qué esta empresa
- Escribe en primera persona`;

  const response = await fetch(`${GEMINI_API_BASE}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(parseGeminiError(response.status, body));
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}

export async function answerQuestions(questionsText, cvText, apiKey) {
  if (!apiKey) throw new Error('Gemini API Key no configurada');

  const prompt = `Eres el candidato (dueño de este CV) respondiendo a preguntas técnicas de un formulario de postulación a un empleo.
Debes responder de manera profesional, directa y sincera, basándote ÚNICAMENTE en la experiencia detallada en tu CV.

TU CV:
${cvText}

PREGUNTAS A RESPONDER:
${questionsText}

INSTRUCCIONES CRÍTICAS:
1. Responde a cada pregunta una por una, manteniendo la numeración original si la hay.
2. Escribe en primera persona ("he trabajado", "mi experiencia").
3. Mantén un tono profesional, técnico y persuasivo.
4. Si hay una tecnología o experiencia que NO está en el CV, sé honesto y di que estás familiarizado o dispuesto a aprender, pero no mientas sobre tener años de experiencia.
5. Sé conciso: las respuestas a formularios suelen tener límites de caracteres (intenta usar 2-4 oraciones por respuesta, máximo).
6. Responde en el mismo idioma en el que estén formuladas las preguntas (si las preguntas están en inglés, responde en inglés; si están en español, en español).

Devuelve únicamente las respuestas redactadas en formato claro de texto plano, listas para copiar y pegar.`;

  const response = await fetch(`${GEMINI_API_BASE}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.5, maxOutputTokens: 2048 }
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(parseGeminiError(response.status, body));
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}
