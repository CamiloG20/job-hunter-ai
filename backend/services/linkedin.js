// LinkedIn Jobs Guest API — no requiere autenticación
// Límite suave: no hacer más de 3 keywords para no ser bloqueado
const LI_BASE = 'https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search';

export async function searchJobs(keywords = []) {
  const results = [];
  const keyword = keywords.slice(0, 2).join(' ');

  try {
    // Busca en Ecuador específicamente
    const ecuadorResults = await fetchLinkedIn(keyword, 'Ecuador', 0);
    results.push(...ecuadorResults);

    // Busca también en modo remoto con las keywords
    const remoteResults = await fetchLinkedIn(keyword, 'Latin America', 0);
    results.push(...remoteResults);
  } catch (e) {
    console.error('LinkedIn service error:', e.message);
  }

  // Deduplicar por id
  const seen = new Set();
  return results.filter(j => seen.has(j.id) ? false : seen.add(j.id));
}

async function fetchLinkedIn(keyword, location, start = 0) {
  const params = new URLSearchParams({
    keywords: keyword,
    location,
    start: String(start),
    f_TPR: 'r604800', // últimos 7 días
  });

  const url = `${LI_BASE}?${params}`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    }
  });

  if (!response.ok) {
    console.warn(`LinkedIn HTTP ${response.status} for "${keyword}" in ${location}`);
    return [];
  }

  const html = await response.text();
  return parseLinkedInHtml(html, location);
}

function parseLinkedInHtml(html, location) {
  const results = [];

  // Extrae cada card de empleo (li elements con base-card)
  const cardRegex = /<li>([\s\S]*?)<\/li>/g;
  let match;
  let count = 0;

  while ((match = cardRegex.exec(html)) !== null && count < 15) {
    const card = match[1];

    // URL e ID del job
    const urlMatch = card.match(/href="(https:\/\/[a-z]{2}\.linkedin\.com\/jobs\/view\/[^"?]+)/);
    if (!urlMatch) continue;

    const jobUrl = urlMatch[1];
    // Extraer el ID numérico de la URL
    const idMatch = jobUrl.match(/jobs\/view\/[^-]+-(\d+)/);
    const jobId = idMatch ? idMatch[1] : `li_${count}_${Date.now()}`;

    // Título
    const titleMatch = card.match(/class="[^"]*base-search-card__title[^"]*"[^>]*>([\s\S]*?)<\/h3>/);
    const title = titleMatch ? stripHtml(titleMatch[1]) : 'Sin título';

    // Empresa
    const companyMatch = card.match(/class="[^"]*base-search-card__subtitle[^"]*"[^>]*>([\s\S]*?)<\/h4>/);
    const company = companyMatch ? stripHtml(companyMatch[1]) : 'Empresa';

    // Ubicación
    const locationMatch = card.match(/class="[^"]*job-search-card__location[^"]*"[^>]*>([\s\S]*?)<\/span>/);
    const jobLocation = locationMatch ? stripHtml(locationMatch[1]) : location;

    // Modalidad (inferida del título/ubicación)
    const isRemote = jobLocation.toLowerCase().includes('remot') ||
                     title.toLowerCase().includes('remoto') ||
                     title.toLowerCase().includes('remote');

    results.push({
      id: `li_${jobId}`,
      source: 'LinkedIn',
      title,
      company,
      location: jobLocation,
      modality: isRemote ? 'Remoto' : 'Presencial/Híbrido',
      salary: null,
      description: '',
      url: jobUrl,
      stack: extractStack(title),
      fetched_at: new Date().toISOString()
    });

    count++;
  }

  return results;
}

function stripHtml(str) {
  return str.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function extractStack(title) {
  const lower = title.toLowerCase();
  const knownStack = [
    'TypeScript', 'JavaScript', 'Node.js', 'NestJS', 'Vue', 'React', 'Angular',
    'Next.js', 'Nuxt', 'PHP', 'Laravel', 'Python', 'Django', 'FastAPI',
    'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'AWS', 'Docker',
    'GraphQL', 'REST', 'Express', 'Go', 'Golang', 'Java', 'Spring', '.NET', 'C#'
  ];
  return knownStack.filter(tech => lower.includes(tech.toLowerCase())).join(', ');
}
