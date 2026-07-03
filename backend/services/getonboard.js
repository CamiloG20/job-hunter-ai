const GOB_BASE = 'https://www.getonbrd.com/api/v0';

export async function searchJobs(keywords = [], page = 1) {
  const topKeywords = keywords.slice(0, 3);

  // Fetch all keywords in parallel instead of sequentially
  const requests = topKeywords.map(keyword => fetchForKeyword(keyword, page));
  const settled = await Promise.allSettled(requests);

  const results = [];
  settled.forEach(result => {
    if (result.status === 'fulfilled') {
      results.push(...result.value);
    }
  });

  // Deduplicate by id
  const seen = new Set();
  return results.filter(j => seen.has(j.id) ? false : seen.add(j.id));
}

async function fetchForKeyword(keyword, page) {
  try {
    const url = `${GOB_BASE}/search/jobs?query=${encodeURIComponent(keyword)}&page=${page}&per_page=20&expand=["company"]`;
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json', 'User-Agent': 'JobHunterAgent/1.0' }
    });

    if (!response.ok) return [];

    const data = await response.json();
    const jobs = data.data || [];
    const results = [];

    for (const job of jobs) {
      const attrs = job.attributes || {};
      const company = attrs.company?.data?.attributes;

      results.push({
        id: `gob_${job.id}`,
        source: 'GetOnBoard',
        title: attrs.title || 'Sin título',
        company: company?.name || attrs.company_name || 'Empresa',
        location: attrs.country || 'LATAM',
        modality: attrs.remote ? 'Remoto' : (attrs.hybrid ? 'Híbrido' : 'Presencial'),
        salary: attrs.min_salary && attrs.max_salary
          ? `${attrs.min_salary}–${attrs.max_salary} ${attrs.currency || 'USD'}`
          : attrs.min_salary ? `Desde ${attrs.min_salary} ${attrs.currency || 'USD'}` : null,
        description: attrs.functions || attrs.desirable || '',
        url: attrs.url || `https://www.getonbrd.com/jobs/${job.id}`,
        stack: extractStack(attrs.functions || '', attrs.desirable || ''),
        fetched_at: new Date().toISOString()
      });
    }

    return results;
  } catch (e) {
    console.error(`GetOnBoard error for "${keyword}":`, e.message);
    return [];
  }
}

function extractStack(text1, text2) {
  const combined = `${text1} ${text2}`.toLowerCase();
  const knownStack = [
    'TypeScript', 'JavaScript', 'Node.js', 'NestJS', 'Vue', 'React', 'Angular',
    'Next.js', 'Nuxt', 'PHP', 'Laravel', 'Python', 'Django', 'FastAPI',
    'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'AWS', 'Docker', 'Kubernetes',
    'GraphQL', 'REST', 'Tailwind', 'Express', 'Go', 'Golang', 'Java', 'Spring'
  ];
  return knownStack
    .filter(tech => combined.includes(tech.toLowerCase()))
    .join(', ');
}
