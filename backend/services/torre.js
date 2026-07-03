const TORRE_BASE = 'https://search.torre.co/opportunities/_search';

export async function searchJobs(keywords = []) {
  const results = [];
  const query = keywords.join(' ');

  try {
    const payload = {
      query,
      aggregate: false,
      size: 30,
      from: 0,
      filters: {
        remote: true
      }
    };

    const response = await fetch(TORRE_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'JobHunterAgent/1.0'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      console.error('Torre.co API error:', response.status);
      return [];
    }

    const data = await response.json();
    const jobs = data.results || [];

    for (const job of jobs) {
      const opp = job.opportunity || job;
      results.push({
        id: `torre_${opp.id}`,
        source: 'Torre.co',
        title: opp.objective || 'Sin título',
        company: opp.organizations?.[0]?.name || opp.organizationName || 'Empresa',
        location: opp.locations?.[0]?.name || 'Remoto',
        modality: opp.remote ? 'Remoto' : 'Presencial',
        salary: opp.compensation
          ? `${opp.compensation.minAmount || '?'}–${opp.compensation.maxAmount || '?'} ${opp.compensation.currency || 'USD'}`
          : null,
        description: opp.details?.length > 0
          ? opp.details.map(d => d.content).join(' ')
          : '',
        url: `https://torre.co/jobs/${opp.slug || opp.id}`,
        stack: opp.skills?.map(s => s.name).join(', ') || '',
        fetched_at: new Date().toISOString()
      });
    }
  } catch (e) {
    console.error('Torre.co service error:', e.message);
  }

  return results;
}
